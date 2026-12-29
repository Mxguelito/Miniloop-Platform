"""Bounded process-local metrics. No request content, identities or database writes."""
from dataclasses import dataclass
from datetime import UTC, datetime
from threading import Lock
from time import monotonic, perf_counter, time

VENTANA = 60
EXCLUIDAS = frozenset(("/health", "/ready", "/admin/plataforma/monitoreo-rendimiento"))


@dataclass
class Minuto:
    solicitudes: int = 0
    errores: int = 0
    lentas: int = 0
    suma_ms: float = 0


class MonitorRendimiento:
    def __init__(self, reloj=monotonic, reloj_utc=time):
        self.reloj = reloj
        self.inicio = reloj()
        self.origen_utc = reloj_utc()
        self.primer_minuto = int(self.origen_utc // 60)
        self.minutos: dict[int, Minuto] = {}
        self.lock = Lock()

    def _instante(self):
        # Monotonic elapsed time avoids discontinuities if the wall clock changes.
        segundos = max(0, self.reloj() - self.inicio)
        return segundos, self.origen_utc + segundos

    def _depurar(self, actual):
        for minuto in tuple(self.minutos):
            if minuto <= actual - VENTANA:
                del self.minutos[minuto]

    def registrar(self, estado: int, duracion_ms: float):
        with self.lock:
            _, ahora = self._instante()
            actual = int(ahora // 60)
            self._depurar(actual)
            dato = self.minutos.setdefault(actual, Minuto())
            dato.solicitudes += 1
            dato.errores += int(500 <= estado <= 599)
            dato.lentas += int(duracion_ms >= 1000)
            dato.suma_ms += duracion_ms

    def consultar(self):
        with self.lock:
            segundos, ahora = self._instante()
            actual = int(ahora // 60)
            self._depurar(actual)
            serie = []
            for minuto in range(actual - VENTANA + 1, actual + 1):
                dato = self.minutos.get(minuto, Minuto())
                observado = minuto >= self.primer_minuto
                serie.append({
                    "minuto": datetime.fromtimestamp(minuto * 60, UTC).isoformat(),
                    "observado": observado,
                    "solicitudes": dato.solicitudes if observado else None,
                    "errores": dato.errores if observado else None,
                    "promedio_ms": round(dato.suma_ms / dato.solicitudes, 1) if dato.solicitudes else None,
                })
            total = sum(d.solicitudes for d in self.minutos.values())
            errores = sum(d.errores for d in self.minutos.values())
            return {
                "alcance": "PROCESO",
                "inicio": datetime.fromtimestamp(self.origen_utc, UTC).isoformat(),
                "actualizado_en": datetime.fromtimestamp(ahora, UTC).isoformat(),
                "segundos_proceso": int(segundos),
                "solicitudes": total,
                "errores": errores,
                "lentas": sum(d.lentas for d in self.minutos.values()),
                "promedio_ms": round(sum(d.suma_ms for d in self.minutos.values()) / total, 1) if total else None,
                "serie": serie,
            }


monitor_rendimiento = MonitorRendimiento()


class MonitoreoRendimientoMiddleware:
    """Count once on final response body; exceptions before a response count as 500."""
    def __init__(self, app, monitor=monitor_rendimiento):
        self.app = app
        self.monitor = monitor

    async def __call__(self, scope, receive, send):
        if (scope["type"] != "http" or scope["method"] == "OPTIONS"
                or scope["path"].rstrip("/") in EXCLUIDAS):
            await self.app(scope, receive, send)
            return

        inicio = perf_counter()
        estado = None
        registrado = False

        async def observar(message):
            nonlocal estado, registrado
            await send(message)
            if message["type"] == "http.response.start":
                estado = message["status"]
            elif (message["type"] == "http.response.body" and not message.get("more_body", False)
                  and estado is not None and not registrado):
                registrado = True
                self.monitor.registrar(estado, (perf_counter() - inicio) * 1000)

        try:
            await self.app(scope, receive, observar)
        except Exception:
            if estado is None and not registrado:
                self.monitor.registrar(500, (perf_counter() - inicio) * 1000)
            raise
