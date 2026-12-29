from controllers.proyecto_comunidad_controller import router as proyecto_comunidad_router
from controllers.auditoria_consorcio_controller import router as auditoria_consorcio_router
from controllers.oferta_consorcio_controller import admin_router as ofertas_admin_router, cliente_router as ofertas_cliente_router
from controllers.contrato_piloto_controller import router as contrato_piloto_router
from controllers.solicitud_legal_controller import router as solicitud_legal_router
from controllers.reclamo_pedido_controller import router as reclamo_pedido_router
from controllers.evento_consorcio_controller import router as evento_consorcio_router
from controllers.documento_consorcio_controller import router as documento_consorcio_router
from controllers.solicitud_consorcio_controller import router as solicitud_consorcio_router
from controllers.comprobante_expensa_controller import router as comprobante_expensa_router
import models.comprobante_expensa
from time import perf_counter
from services.monitoreo_seguridad_service import MonitoreoSeguridadMiddleware
from services.monitoreo_rendimiento_service import MonitoreoRendimientoMiddleware
from fastapi import Depends, FastAPI, Request, Response
from sqlalchemy.orm import Session
from database import get_db
from services.readiness_service import base_lista
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.cors import CORSMiddleware
from controllers.usuario_controller import router as usuario_router
from controllers.auth_controller import router as auth_router
from controllers.comercio_controller import router as comercio_router
from controllers.producto_controller import router as producto_router
from controllers.pedido_controller import router as pedido_router
from controllers.consorcio_controller import router as consorcio_router
from controllers.invitacion_consorcio_controller import (router as invitacion_consorcio_router)
from controllers.comunicado_controller import (router as comunicado_router)
from controllers.gasto_controller import (    router as gasto_router)
from controllers.ingreso_controller import (    router as ingreso_router)
from controllers.resumen_economico_controller import (    router as resumen_economico_router)
from controllers.unidad_controller import (    router as unidad_router)
from controllers.liquidacion_controller import (    router as liquidacion_router)
from controllers.expensa_controller import router as expensa_router
from controllers.resumen_comercial_controller import router as resumen_comercial_router
from controllers.venta_presencial_controller import router as venta_presencial_router
from controllers.valoracion_comercio_controller import router as valoracion_comercio_router
from controllers.catalogo_cliente_controller import router as catalogo_cliente_router
from controllers.canje_comunitario_controller import router as canje_comunitario_router
from controllers.promocion_comunitaria_controller import router as promocion_comunitaria_router
from controllers.comercio_comunitario_controller import router as comercio_comunitario_router
from controllers.cuenta_corriente_controller import router as cuenta_corriente_router
from controllers.repartidor_controller import router as repartidor_router
from controllers.zona_controller import router as zona_router
from controllers.entrega_controller import router as entrega_router
from controllers.calificacion_repartidor_controller import (    router as calificacion_repartidor_router,)
from controllers.analytics_controller import (router as analytics_router,)
from controllers.plan_controller import router as plan_router
from controllers.webhook_controller import router as webhook_router
from controllers.control_plataforma_controller import router as control_plataforma_router
from controllers.actividad_controller import router as actividad_router
from core.config import obtener_configuracion
from core.security_headers import SecurityHeadersMiddleware

config = obtener_configuracion()

app = FastAPI(
    title="MiniLoop API",
    version="0.1.0",
    docs_url=None if config.es_produccion else "/docs",
    redoc_url=None if config.es_produccion else "/redoc",
    openapi_url=None if config.es_produccion else "/openapi.json",
)


app.add_middleware(GZipMiddleware, minimum_size=1024, compresslevel=4)

@app.middleware("http")
async def medir_respuesta(request: Request, call_next):
    inicio = perf_counter()
    response = await call_next(request)
    response.headers["Server-Timing"] = f"app;dur={(perf_counter() - inicio) * 1000:.2f}"
    return response

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(MonitoreoSeguridadMiddleware)
app.add_middleware(MonitoreoRendimientoMiddleware)

app.include_router(usuario_router)
app.include_router(auth_router)
app.include_router(comercio_router)
app.include_router(producto_router)
app.include_router(pedido_router)
app.include_router(consorcio_router)
app.include_router(invitacion_consorcio_router)
app.include_router(comunicado_router)
app.include_router(gasto_router)
app.include_router(ingreso_router)
app.include_router(resumen_economico_router)
app.include_router(unidad_router)
app.include_router(liquidacion_router)
app.include_router(expensa_router)
app.include_router(cuenta_corriente_router)
app.include_router(comercio_comunitario_router)
app.include_router(promocion_comunitaria_router)
app.include_router(canje_comunitario_router)
app.include_router(catalogo_cliente_router)
app.include_router(valoracion_comercio_router)
app.include_router(venta_presencial_router)
app.include_router(resumen_comercial_router)
app.include_router(comprobante_expensa_router)
app.include_router(repartidor_router)
app.include_router(zona_router)
app.include_router(entrega_router)
app.include_router(calificacion_repartidor_router)
app.include_router(analytics_router)
app.include_router(control_plataforma_router)
app.include_router(solicitud_legal_router)
app.include_router(contrato_piloto_router)
app.include_router(ofertas_admin_router)
app.include_router(ofertas_cliente_router)
app.include_router(auditoria_consorcio_router)
app.include_router(actividad_router)
app.include_router(reclamo_pedido_router)
app.include_router(plan_router)
app.include_router(webhook_router)

@app.get("/")
def root():
    return {
        "message": "MiniLoop API",
        "status": "online"
    }


@app.get("/ready")
def ready(response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    lista = base_lista(db)
    if not lista:
        response.status_code = 503
    return {"status": "ready" if lista else "not_ready"}


@app.get("/health")
def health():
    return {
        "status": "ok"
    }


app.include_router(solicitud_consorcio_router)

app.include_router(documento_consorcio_router)

app.include_router(evento_consorcio_router)


app.include_router(proyecto_comunidad_router)
