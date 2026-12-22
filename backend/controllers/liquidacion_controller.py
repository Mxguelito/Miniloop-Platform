from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.liquidacion import (
    LiquidacionCreate,
    LiquidacionResponse,
    LiquidacionDetalleResponse,
)
from services.liquidacion_service import LiquidacionService


router = APIRouter(
    prefix="/consorcios",
    tags=["Liquidaciones"]
)


# =========================
# GENERAR LIQUIDACIÓN
# =========================

@router.post(
    "/{consorcio_id}/liquidaciones",
    response_model=LiquidacionResponse,
    status_code=status.HTTP_201_CREATED
)
def generar_liquidacion(
    consorcio_id: int,
    data: LiquidacionCreate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = LiquidacionService(db)

    return service.generar(
        consorcio_id=consorcio_id,
        data=data,
        usuario=usuario
    )

# =========================
# LISTAR LIQUIDACIONES
# =========================

@router.get(
    "/{consorcio_id}/liquidaciones",
    response_model=list[LiquidacionResponse]
)
def listar_liquidaciones(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = LiquidacionService(db)

    return service.listar(
        consorcio_id=consorcio_id,
        usuario=usuario
    )

# =========================
# OBTENER DETALLE
# =========================

@router.get(
    "/{consorcio_id}/liquidaciones/{liquidacion_id}",
    response_model=LiquidacionDetalleResponse
)
def obtener_detalle_liquidacion(
    consorcio_id: int,
    liquidacion_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = LiquidacionService(db)

    liquidacion, expensas = (
        service.obtener_detalle(
            consorcio_id=consorcio_id,
            liquidacion_id=liquidacion_id,
            usuario=usuario
        )
    )

    return {
        "id": liquidacion.id,
        "consorcio_id": liquidacion.consorcio_id,
        "mes": liquidacion.mes,
        "anio": liquidacion.anio,
        "total_gastos": liquidacion.total_gastos,
        "fecha_generacion": liquidacion.fecha_generacion,
        "estado": liquidacion.estado,
        "expensas": expensas,
    }

from pydantic import BaseModel, Field
from services.cierre_liquidacion_service import CierreLiquidacionService

class CierreCreate(BaseModel):
    observaciones: str = Field(default="", max_length=3000)

@router.post("/{consorcio_id}/liquidaciones/{liquidacion_id}/cierre")
def cerrar_liquidacion(consorcio_id: int, liquidacion_id: int, data: CierreCreate,
    db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return CierreLiquidacionService(db).cerrar(consorcio_id, liquidacion_id, usuario, data.observaciones)


from fastapi.responses import Response
from services.liquidacion_pdf_service import LiquidacionPdfService

@router.get("/{consorcio_id}/liquidaciones/{liquidacion_id}/pdf")
def descargar_liquidacion(consorcio_id: int, liquidacion_id: int,
    db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    contenido = LiquidacionPdfService(db).generar(consorcio_id, liquidacion_id, usuario)
    return Response(contenido, media_type="application/pdf", headers={
        "Content-Disposition": f'attachment; filename="liquidacion-{liquidacion_id}.pdf"',
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"
    })


class AclaracionCreate(BaseModel):
    texto: str = Field(min_length=1, max_length=3000)

@router.post("/{consorcio_id}/liquidaciones/{liquidacion_id}/aclaraciones", status_code=201)
def registrar_aclaracion(consorcio_id: int, liquidacion_id: int, data: AclaracionCreate,
    db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return CierreLiquidacionService(db).aclarar(consorcio_id, liquidacion_id, usuario, data.texto)

@router.get("/{consorcio_id}/liquidaciones/{liquidacion_id}/aclaraciones")
def listar_aclaraciones(consorcio_id: int, liquidacion_id: int,
    db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    liquidacion, _ = LiquidacionService(db).obtener_detalle(consorcio_id, liquidacion_id, usuario)
    return [{"numero": x["numero"], "texto": x["texto"], "fecha": x["fecha"]}
            for x in (liquidacion.aclaraciones or [])]


from sqlalchemy import select
from models.archivo_liquidacion import ArchivoLiquidacion
from models.liquidacion import Liquidacion
from repositories.consorcio_repository import ConsorcioRepository
from services.suscripcion_service import SuscripcionService
from fastapi import HTTPException

def _archivos_permitidos(db, consorcio_id, liquidacion_id, usuario):
    repo = ConsorcioRepository(db)
    if not repo.es_miembro(consorcio_id, usuario.id):
        raise HTTPException(403, "Sin acceso")
    SuscripcionService(db).validar_acceso(consorcio_id)
    liquidacion = db.get(Liquidacion, liquidacion_id)
    if liquidacion is None or liquidacion.consorcio_id != consorcio_id:
        raise HTTPException(404, "Liquidación no encontrada")
    query = select(ArchivoLiquidacion).where(ArchivoLiquidacion.liquidacion_id == liquidacion_id)
    if not repo.es_administrador(consorcio_id, usuario.id):
        unidad = repo.obtener_unidad_usuario(consorcio_id, usuario.id)
        from sqlalchemy import or_
        query = query.where(or_(ArchivoLiquidacion.origen == "GASTO",
            (ArchivoLiquidacion.origen == "EXPENSA") & (ArchivoLiquidacion.unidad_id == unidad) & (ArchivoLiquidacion.unidad_id.is_not(None))))
    return query

@router.get("/{consorcio_id}/liquidaciones/{liquidacion_id}/archivos")
def listar_archivos_historicos(consorcio_id: int, liquidacion_id: int,
    db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return [{"id": a.id, "origen": a.origen, "origen_id": a.origen_id, "sha256": a.sha256}
            for a in db.scalars(_archivos_permitidos(db, consorcio_id, liquidacion_id, usuario)).all()]

@router.get("/{consorcio_id}/liquidaciones/{liquidacion_id}/archivos/{archivo_id}")
def descargar_archivo_historico(consorcio_id: int, liquidacion_id: int, archivo_id: int,
    db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    a = db.scalar(_archivos_permitidos(db, consorcio_id, liquidacion_id, usuario).where(ArchivoLiquidacion.id == archivo_id))
    if a is None:
        raise HTTPException(404, "Archivo no encontrado")
    from hashlib import sha256
    if sha256(a.contenido).hexdigest() != a.sha256:
        raise HTTPException(409, "El archivo archivado no supera la verificación de integridad")
    extension = {"application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png"}.get(a.tipo, "bin")
    return Response(a.contenido, media_type="application/octet-stream", headers={
        "Content-Disposition": f'attachment; filename="respaldo-{a.id}.{extension}"',
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"})


from services.reconocimiento_service import ReconocimientoService

@router.get("/{consorcio_id}/reconocimientos/personales")
def reconocimientos_personales(consorcio_id: int, response: Response, db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ReconocimientoService(db).obtener(consorcio_id, usuario.id)


class RankingConsent(BaseModel):
    aceptar: bool

@router.get("/{consorcio_id}/reconocimientos/ranking")
def ranking_comunitario(consorcio_id: int, response: Response, db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ReconocimientoService(db).ranking(consorcio_id, usuario.id)

@router.put("/{consorcio_id}/reconocimientos/participacion")
def participar_ranking(consorcio_id: int, data: RankingConsent, response: Response, db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ReconocimientoService(db).participar(consorcio_id, usuario.id, data.aceptar)
