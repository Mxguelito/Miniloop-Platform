"""Count response signals without retaining identity or request content."""
import logging
from datetime import UTC, datetime, timedelta

from starlette.concurrency import run_in_threadpool
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from database import SessionLocal
from models.auditoria_admin import AuditoriaAdmin
from models.senal_seguridad import CATEGORIAS, SenalSeguridad

logger = logging.getLogger(__name__)


def clasificar_respuesta(ruta: str | None, metodo: str, estado: int) -> str | None:
    if not ruta or metodo == "OPTIONS" or estado not in (401, 403, 429):
        return None
    prefijo = "LOGIN" if ruta == "/auth/login" and metodo == "POST" else "API"
    return f"{prefijo}_{estado}"


def hora_utc(valor: datetime) -> datetime:
    if valor.tzinfo is None:
        valor = valor.replace(tzinfo=UTC)
    return valor.astimezone(UTC).replace(minute=0, second=0, microsecond=0)


def registrar_senal(categoria: str, ahora: datetime | None = None) -> None:
    if categoria not in CATEGORIAS:
        raise ValueError("Categoría inválida")
    try:
        with SessionLocal() as db:
            tabla = SenalSeguridad.__table__
            insertar = pg_insert if db.get_bind().dialect.name == "postgresql" else sqlite_insert
            stmt = insertar(tabla).values(hora=hora_utc(ahora or datetime.now(UTC)), categoria=categoria, cantidad=1)
            db.execute(stmt.on_conflict_do_update(
                index_elements=[tabla.c.hora, tabla.c.categoria],
                set_={"cantidad": tabla.c.cantidad + 1},
            ))
            db.commit()
    except Exception:
        # Observability failure must not alter a rejected request or expose inputs.
        logger.warning("security_signal_write_failed")


def consultar_monitoreo(db, horas: int, ahora: datetime | None = None) -> dict:
    if horas not in (24, 168):
        raise ValueError("Periodo inválido")
    ahora = ahora or datetime.now(UTC)
    inicio = hora_utc(ahora) - timedelta(hours=horas - 1)
    fin = hora_utc(ahora) + timedelta(hours=1)
    claves = tuple(c.lower() for c in CATEGORIAS) + ("accesos_confirmados", "sesiones_revocadas")
    puntos = {
        inicio + timedelta(hours=i): dict.fromkeys(claves, 0)
        for i in range(horas)
    }
    for hora, categoria, cantidad in db.execute(select(
        SenalSeguridad.hora, SenalSeguridad.categoria, SenalSeguridad.cantidad
    ).where(SenalSeguridad.hora >= inicio, SenalSeguridad.hora < fin)):
        puntos[hora_utc(hora)][categoria.lower()] = cantidad

    a = AuditoriaAdmin
    if db.get_bind().dialect.name == "postgresql":
        bucket = func.date_trunc("hour", func.timezone("UTC", a.creado_en))
    else:
        bucket = func.strftime("%Y-%m-%dT%H:00:00", a.creado_en)
    acciones = {"ACCESO_CONFIRMADO": "accesos_confirmados", "SESIONES_REVOCADAS": "sesiones_revocadas"}
    for hora, accion, cantidad in db.execute(select(bucket, a.accion, func.count()).where(
        a.accion.in_(acciones), a.creado_en >= inicio, a.creado_en < fin,
    ).group_by(bucket, a.accion)):
        if isinstance(hora, str):
            hora = datetime.fromisoformat(hora)
        puntos[hora_utc(hora)][acciones[accion]] = cantidad
    # Provisional review thresholds, not attack detection or automatic sanctions.
    reglas = (
        ("LOGIN_401", "Ingresos rechazados", ("login_401",), 20),
        ("HTTP_429", "Límites de solicitudes", ("login_429", "api_429"), 10),
        ("API_403", "Accesos API denegados", ("api_403",), 30),
    )
    alertas = []
    for codigo, titulo, campos, umbral in reglas:
        coincidencias = [(hora, sum(p[c] for c in campos)) for hora, p in puntos.items()]
        activas = [(hora, cantidad) for hora, cantidad in coincidencias if cantidad >= umbral]
        if activas:
            hora, cantidad = activas[-1]
            alertas.append(dict(codigo=codigo, titulo=titulo, hora=hora.isoformat(),
                                cantidad=cantidad, umbral=umbral, horas_con_senal=len(activas)))
    return {
        "alertas": alertas,
        "horas": horas, "actualizado_en": ahora.isoformat(),
        "serie": [{"hora": hora.isoformat(), **valores} for hora, valores in puntos.items()],
        "totales": {clave: sum(p[clave] for p in puntos.values()) for clave in claves},
    }


class MonitoreoSeguridadMiddleware:
    """Observe completed responses after request-scoped sessions close."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        estado = None

        async def observar(message):
            nonlocal estado
            if message["type"] == "http.response.start":
                estado = message["status"]
            await send(message)

        await self.app(scope, receive, observar)
        ruta = getattr(scope.get("route"), "path", None)
        categoria = clasificar_respuesta(ruta, scope["method"], estado)
        if categoria:
            await run_in_threadpool(registrar_senal, categoria)
