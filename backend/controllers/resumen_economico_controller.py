from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response

from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user

from models.usuario import Usuario

from schemas.resumen_economico import (
    ResumenEconomicoResponse
)

from services.resumen_economico_service import (
    ResumenEconomicoService
)

from services.informe_economico_service import (
    InformeEconomicoService
)


router = APIRouter(
    prefix="/consorcios",
    tags=["Resumen económico"]
)


# =========================
# VER RESUMEN ECONÓMICO
# =========================

@router.get(
    "/{consorcio_id}/resumen-economico",
    response_model=ResumenEconomicoResponse
)
def obtener_resumen_economico(
    consorcio_id: int,
    response: Response,
    mes: int | None = Query(
        default=None,
        ge=1,
        le=12
    ),
    anio: int | None = Query(
        default=None,
        ge=1,
        le=9999
    ),
    incluir_historial: bool = Query(default=True),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):

    response.headers["Cache-Control"] = "private, no-store"
    service = ResumenEconomicoService(db)

    return service.obtener(
        consorcio_id=consorcio_id,
        usuario=usuario,
        mes=mes,
        anio=anio,
        incluir_historial=incluir_historial
    )


# =========================
# DESCARGAR INFORME ECONÓMICO
# =========================

@router.get(
    "/{consorcio_id}/resumen-economico/pdf",
    response_class=Response,
    responses={
        200: {
            "content": {
                "application/pdf": {}
            },
            "description": "Informe económico en PDF"
        }
    }
)
def descargar_informe_economico(
    consorcio_id: int,
    mes: int = Query(
        ...,
        ge=1,
        le=12
    ),
    anio: int = Query(
        ...,
        ge=1,
        le=9999
    ),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):

    service = InformeEconomicoService(db)

    contenido = service.generar(
        consorcio_id=consorcio_id,
        usuario=usuario,
        mes=mes,
        anio=anio
    )

    nombre_archivo = (
        f"informe-economico-"
        f"{consorcio_id}-"
        f"{anio}-{mes:02d}.pdf"
    )

    return Response(
        content=contenido,
        media_type="application/pdf",
        headers={
            "Content-Disposition": (
                f'attachment; filename="{nombre_archivo}"'
            ),
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff"
        }
    )