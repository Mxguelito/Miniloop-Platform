from concurrent.futures import ThreadPoolExecutor
from unittest.mock import Mock

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from services.monitoreo_rendimiento_service import MonitorRendimiento, MonitoreoRendimientoMiddleware


def test_ventana_acotada_y_distincion_sin_datos():
    reloj = Mock(return_value=100)
    m = MonitorRendimiento(reloj, lambda: 1_800_000_000)
    inicial = m.consultar()
    assert len(inicial["serie"]) == 60
    assert inicial["serie"][0]["solicitudes"] is None
    assert inicial["serie"][-1]["solicitudes"] == 0
    assert inicial["promedio_ms"] is None
    m.registrar(200, 100)
    m.registrar(503, 1100)
    r = m.consultar()
    assert (r["solicitudes"], r["errores"], r["lentas"], r["promedio_ms"]) == (2, 1, 1, 600)
    reloj.return_value += 60
    assert m.consultar()["serie"][-1]["promedio_ms"] is None
    for _ in range(120):
        reloj.return_value += 60
        m.registrar(200, 1)
    assert len(m.minutos) == 60
    assert m.consultar()["solicitudes"] == 60
    assert m.consultar()["errores"] == 0


def test_incrementos_concurrentes():
    m = MonitorRendimiento()
    with ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(lambda _: m.registrar(500, 10), range(2000)))
    assert m.consultar()["solicitudes"] == 2000
    assert m.consultar()["errores"] == 2000


def test_middleware_respuestas_y_privacidad():
    app = FastAPI()
    m = MonitorRendimiento()
    app.add_middleware(MonitoreoRendimientoMiddleware, monitor=m)

    @app.get("/privado/{id}")
    def prueba(id: int):
        if id == 1:
            raise HTTPException(403)
        if id == 2:
            raise RuntimeError("contenido privado")
        if id == 3:
            raise HTTPException(503)
        return {"dato": "privado"}

    @app.get("/health")
    @app.get("/ready")
    @app.get("/admin/plataforma/monitoreo-rendimiento")
    def sonda():
        return {}

    with TestClient(app, raise_server_exceptions=False) as c:
        for id, estado in ((1,403),(2,500),(3,503),(4,200)):
            assert c.get(f"/privado/{id}?dato=secreto").status_code == estado
        for ruta in ("/health", "/ready", "/admin/plataforma/monitoreo-rendimiento"):
            assert c.get(ruta).status_code == 200
        c.options("/privado/4")
        assert c.get("/no-encontrado").status_code == 404
    r = m.consultar()
    assert (r["solicitudes"], r["errores"]) == (5, 2)
    assert "secreto" not in str(r) and "privado" not in str(r)


def test_endpoint_super_admin():
    import main  # register full model graph
    from controllers.control_plataforma_controller import router
    from dependencies.auth_dependency import get_current_user
    from models.usuario import Usuario

    app = FastAPI()
    app.include_router(router)
    actual = Usuario(id=1, rol_global="USUARIO", estado="ACTIVO")
    app.dependency_overrides[get_current_user] = lambda: actual
    try:
        with TestClient(app) as c:
            ruta = "/admin/plataforma/monitoreo-rendimiento"
            assert c.get(ruta).status_code == 403
            actual.rol_global = "SUPER_ADMIN"
            respuesta = c.get(ruta)
            assert respuesta.status_code == 200
            assert "no-store" in respuesta.headers["Cache-Control"]
            assert respuesta.json()["alcance"] == "PROCESO"
    finally:
        app.dependency_overrides.pop(get_current_user, None)
