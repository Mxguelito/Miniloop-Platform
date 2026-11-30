from urllib.parse import quote

from fastapi import (
    APIRouter,
    Depends,
    File,
    UploadFile,
    status
)

from fastapi.responses import Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user

from models.usuario import Usuario

from schemas.gasto import GastoCreate, GastoResponse

from services.gasto_service import GastoService
from services.comprobante_gasto_service import (
    ComprobanteGastoService
)


router = APIRouter(
    prefix="/consorcios",
    tags=["Gastos"]
)


# =========================
# REGISTRAR GASTO
# =========================

@router.post(
    "/{consorcio_id}/gastos",
    response_model=GastoResponse,
    status_code=status.HTTP_201_CREATED
)
def registrar_gasto(
    consorcio_id: int,
    data: GastoCreate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):

    service = GastoService(db)

    return service.crear(
        consorcio_id=consorcio_id,
        data=data,
        usuario=usuario
    )


# =========================
# LISTAR GASTOS
# =========================

@router.get(
    "/{consorcio_id}/gastos",
    response_model=list[GastoResponse]
)
def listar_gastos(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):

    service = GastoService(db)

    return service.listar(
        consorcio_id=consorcio_id,
        usuario=usuario
    )


# =========================
# ADJUNTAR COMPROBANTE
# =========================

@router.post(
    "/{consorcio_id}/gastos/{gasto_id}/comprobante",
    status_code=status.HTTP_201_CREATED
)
def adjuntar_comprobante(
    consorcio_id: int,
    gasto_id: int,
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):

    service = ComprobanteGastoService(db)

    try:

        contenido = archivo.file.read(
            service.MAXIMO_BYTES + 1
        )

        comprobante = service.adjuntar(
            consorcio_id=consorcio_id,
            gasto_id=gasto_id,
            usuario=usuario,
            nombre_archivo=archivo.filename or "",
            tipo_contenido=archivo.content_type or "",
            contenido=contenido
        )

        return {
            "id": comprobante.id,
            "gasto_id": comprobante.gasto_id,
            "nombre_archivo": comprobante.nombre_archivo,
            "tipo_contenido": comprobante.tipo_contenido,
            "mensaje": "Comprobante adjuntado correctamente"
        }

    finally:

        archivo.file.close()


# =========================
# DESCARGAR COMPROBANTE
# =========================

@router.get(
    "/{consorcio_id}/gastos/{gasto_id}/comprobante"
)
def descargar_comprobante(
    consorcio_id: int,
    gasto_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):

    service = ComprobanteGastoService(db)

    comprobante = service.obtener(
        consorcio_id=consorcio_id,
        gasto_id=gasto_id,
        usuario=usuario
    )

    nombre_codificado = quote(
        comprobante.nombre_archivo,
        safe=""
    )

    return Response(
        content=comprobante.contenido,
        media_type=comprobante.tipo_contenido,
        headers={
            "Content-Disposition": (
                "attachment; "
                f"filename*=UTF-8''{nombre_codificado}"
            ),
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, no-store"
        }
    )