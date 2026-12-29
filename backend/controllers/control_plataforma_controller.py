from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from services.monitoreo_seguridad_service import consultar_monitoreo
from services.auditoria_admin_service import ACCIONES, consultar_auditoria
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_super_admin
from services.control_plataforma_service import obtener_control_plataforma
from services.operaciones_plataforma_service import consultar_operaciones, resumen_calidad
from services.directorio_plataforma_service import consultar_directorio, resumen_periodo

router = APIRouter(prefix="/admin/plataforma", tags=["Control de plataforma"],
                   dependencies=[Depends(get_current_super_admin)])


@router.get("/resumen")
def resumen(response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    return obtener_control_plataforma(db)


@router.get("/registros/{area}")
def registros(
    area: Literal["usuarios", "consorcios", "comercios", "repartidores", "pedidos", "entregas", "suscripciones", "cobros"],
    response: Response,
    mes: str | None = None,
    estado: str | None = Query(None, max_length=40),
    q: str = Query("", max_length=100),
    pagina: int = Query(1, ge=1, le=100000),
    registro_id: int | None = Query(None, gt=0, le=2147483647),
    perfil: Literal["SUPER_ADMIN", "CONSORCIO", "COMERCIO", "DELIVERY", "SIN_VINCULOS"] | None = None,
    zona_id: int | None = Query(None, gt=0, le=2147483647),
    sin_zona_activa: bool = False,
    limite: int = Query(25, ge=1, le=100),
    db: Session = Depends(get_db),
):
    response.headers["Cache-Control"] = "private, no-store"
    if perfil and area != "usuarios":
        raise HTTPException(422, "El filtro de perfil corresponde a usuarios")
    if (zona_id is not None or sin_zona_activa) and area != "consorcios":
        raise HTTPException(422, "El filtro de zona corresponde a consorcios")
    if zona_id is not None and sin_zona_activa:
        raise HTTPException(422, "Elegí un único filtro de zona")
    return consultar_directorio(db, area, mes, estado, q, pagina, limite, registro_id=registro_id,
                                perfil=perfil, zona_id=zona_id, sin_zona_activa=sin_zona_activa)


@router.get("/periodo")
def periodo(response: Response, mes: str, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    return resumen_periodo(db, mes)


@router.get("/operaciones")
def operaciones(response: Response,
    tipo: Literal["CONFIRMACION","PEDIDO_ANTIGUO","SIN_REPARTIDOR","LLEGADA_COMERCIO","ESPERA_CLIENTE","RECLAMO_ANTIGUO","INCIDENCIAS","COMERCIO_SIN_ZONA","COMERCIO_SIN_CATALOGO"]="CONFIRMACION",
    pagina: int=Query(1,ge=1,le=100000), limite:int=Query(25,ge=1,le=100),
    zona_id:int|None=Query(None,gt=0), db:Session=Depends(get_db)):
    response.headers["Cache-Control"]="private, no-store"
    return consultar_operaciones(db,tipo,pagina,limite,zona_id)


@router.get("/calidad")
def calidad(response:Response,db:Session=Depends(get_db)):
    response.headers["Cache-Control"]="private, no-store"
    return resumen_calidad(db)

@router.get("/auditoria")
def auditoria(response: Response, limite: int = Query(25, ge=1, le=100),
              antes_de: int | None = Query(None, gt=0),
              accion: str | None = Query(None, max_length=50),
              consorcio_id: int | None = Query(None, gt=0),
              actor_id: int | None = Query(None, gt=0),
              rol_evento: Literal["USUARIO", "SUPER_ADMIN", "SIN_REGISTRO"] | None = None,
              db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    if accion is not None and accion not in ACCIONES:
        raise HTTPException(422, "Acción de auditoría inválida")
    return consultar_auditoria(db, limite, antes_de, accion, consorcio_id, actor_id, identidad_actual=True, rol_evento=rol_evento)



@router.get("/monitoreo-seguridad")
def monitoreo_seguridad(response: Response, horas: Literal["24", "168"] = "24", db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "private, no-store"
    return consultar_monitoreo(db, int(horas))
