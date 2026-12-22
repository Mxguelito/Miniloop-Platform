from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.comunicado import (
    ComunicadoCreate,
    ComunicadoResponse,
)
from services.comunicado_service import ComunicadoService


router = APIRouter(
    prefix="/consorcios",
    tags=["Comunicados"]
)


# =========================
# PUBLICAR COMUNICADO
# =========================

@router.post(
    "/{consorcio_id}/comunicados",
    response_model=ComunicadoResponse,
    status_code=status.HTTP_201_CREATED
)
def crear_comunicado(
    consorcio_id: int,
    data: ComunicadoCreate,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = ComunicadoService(db)

    return service.crear(
        consorcio_id,
        data,
        usuario
    )


# =========================
# LISTAR COMUNICADOS
# =========================

@router.get(
    "/{consorcio_id}/comunicados",
    response_model=list[ComunicadoResponse]
)
def listar_comunicados(
    consorcio_id: int,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(get_current_user)
):
    service = ComunicadoService(db)

    return service.listar(
        consorcio_id,
        usuario
    )

@router.get("/{consorcio_id}/comunicados/lecturas", response_model=list[int])
def listar_lecturas(consorcio_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return ComunicadoService(db).listar_lecturas(consorcio_id, usuario)


@router.put("/{consorcio_id}/comunicados/{comunicado_id}/lectura")
def confirmar_lectura(consorcio_id: int, comunicado_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return ComunicadoService(db).confirmar_lectura(consorcio_id, comunicado_id, usuario)

@router.put("/{consorcio_id}/comunicados/{comunicado_id}", response_model=ComunicadoResponse)
def actualizar_comunicado(consorcio_id: int, comunicado_id: int, data: ComunicadoCreate, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return ComunicadoService(db).modificar(consorcio_id, comunicado_id, usuario, data)


@router.delete("/{consorcio_id}/comunicados/{comunicado_id}", status_code=204)
def eliminar_comunicado(consorcio_id: int, comunicado_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    ComunicadoService(db).modificar(consorcio_id, comunicado_id, usuario)
    return Response(status_code=204)


@router.get("/{consorcio_id}/comunicados/estadisticas")
def estadisticas(consorcio_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    from sqlalchemy import select, func
    from models.comunicado import Comunicado, LecturaComunicado
    ComunicadoService(db)._validar_lector(consorcio_id, usuario)
    filas = db.execute(select(Comunicado.id, func.count(LecturaComunicado.usuario_id)).outerjoin(
        LecturaComunicado, LecturaComunicado.comunicado_id == Comunicado.id
    ).where(Comunicado.consorcio_id == consorcio_id).group_by(Comunicado.id)).all()
    return {str(id): cantidad for id, cantidad in filas}
