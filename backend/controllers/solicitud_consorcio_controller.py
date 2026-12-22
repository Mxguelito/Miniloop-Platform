from fastapi import APIRouter, Depends
from database import get_db
from dependencies.auth_dependency import get_current_user
from schemas.solicitud_consorcio import SolicitudCreate, SolicitudUpdate, SolicitudResponse
from services.solicitud_consorcio_service import SolicitudConsorcioService

router = APIRouter(prefix="/consorcios/{consorcio_id}/solicitudes", tags=["Solicitudes"])


@router.get("", response_model=list[SolicitudResponse])
def listar(consorcio_id: int, db=Depends(get_db), usuario=Depends(get_current_user)):
    return SolicitudConsorcioService(db).listar(consorcio_id, usuario)


@router.post("", response_model=SolicitudResponse, status_code=201)
def crear(consorcio_id: int, data: SolicitudCreate, db=Depends(get_db), usuario=Depends(get_current_user)):
    return SolicitudConsorcioService(db).crear(consorcio_id, usuario, data)


@router.patch("/{solicitud_id}", response_model=SolicitudResponse)
def actualizar(consorcio_id: int, solicitud_id: int, data: SolicitudUpdate, db=Depends(get_db), usuario=Depends(get_current_user)):
    return SolicitudConsorcioService(db).actualizar(consorcio_id, solicitud_id, usuario, data)
