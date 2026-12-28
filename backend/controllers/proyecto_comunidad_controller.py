from fastapi import APIRouter, Depends, Query, Response
from database import get_db
from dependencies.auth_dependency import get_current_user
from schemas.proyecto_comunidad import (
    ProyectoCreate, ProyectoCambio, ProyectoVinculo, ProyectoResponse,
    ProyectosResponse, GastosProyectoResponse, HistorialProyectoResponse,
)
from services.proyecto_comunidad_service import ProyectoComunidadService

router = APIRouter(prefix="/consorcios/{consorcio_id}/proyectos", tags=["Proyectos comunitarios"])


@router.get("", response_model=ProyectosResponse)
def listar(consorcio_id: int, response: Response, limite: int = Query(20, ge=1, le=50),
           antes_de: int | None = Query(None, gt=0), db=Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ProyectoComunidadService(db).listar(consorcio_id, usuario, limite, antes_de)


@router.post("", response_model=ProyectoResponse, status_code=201)
def crear(consorcio_id: int, data: ProyectoCreate, response: Response, db=Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ProyectoComunidadService(db).crear(consorcio_id, usuario, data)


@router.get("/{pid}", response_model=ProyectoResponse)
def detalle(consorcio_id: int, pid: int, response: Response, db=Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ProyectoComunidadService(db).detalle(consorcio_id, pid, usuario)


@router.patch("/{pid}/etapa", response_model=ProyectoResponse)
def cambiar(consorcio_id: int, pid: int, data: ProyectoCambio, response: Response, db=Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ProyectoComunidadService(db).cambiar(consorcio_id, pid, usuario, data)


@router.get("/{pid}/gastos", response_model=GastosProyectoResponse)
def gastos(consorcio_id: int, pid: int, response: Response, limite: int = Query(20, ge=1, le=50),
           antes_de: int | None = Query(None, gt=0), db=Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ProyectoComunidadService(db).gastos(consorcio_id, pid, usuario, limite, antes_de)


@router.get("/{pid}/gastos-disponibles", response_model=GastosProyectoResponse)
def disponibles(consorcio_id: int, pid: int, response: Response, limite: int = Query(20, ge=1, le=50),
                antes_de: int | None = Query(None, gt=0), buscar: str | None = Query(None, max_length=100),
                db=Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ProyectoComunidadService(db).gastos(consorcio_id, pid, usuario, limite, antes_de, True, buscar)


@router.post("/{pid}/gastos/vincular", response_model=ProyectoResponse)
def vincular(consorcio_id: int, pid: int, data: ProyectoVinculo, response: Response, db=Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ProyectoComunidadService(db).vincular(consorcio_id, pid, usuario, data)


@router.post("/{pid}/gastos/desvincular", response_model=ProyectoResponse)
def desvincular(consorcio_id: int, pid: int, data: ProyectoVinculo, response: Response, db=Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ProyectoComunidadService(db).vincular(consorcio_id, pid, usuario, data, True)


@router.get("/{pid}/historial", response_model=HistorialProyectoResponse)
def historial(consorcio_id: int, pid: int, response: Response, limite: int = Query(20, ge=1, le=50),
              antes_de: int | None = Query(None, gt=0), db=Depends(get_db), usuario=Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return ProyectoComunidadService(db).historial(consorcio_id, pid, usuario, limite, antes_de)
