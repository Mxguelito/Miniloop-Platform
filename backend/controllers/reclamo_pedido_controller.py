from typing import Literal
from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from database import get_db
from dependencies.auth_dependency import get_current_user, get_current_super_admin
from services import reclamo_pedido_service as servicio

router=APIRouter(tags=["Atención de pedidos"])
Rol=Literal["CLIENTE","COMERCIO"]

class Alta(BaseModel):
    rol: Rol
    motivo: str = Field(min_length=1,max_length=40)
    descripcion: str = Field(min_length=1,max_length=1500)

class Decision(BaseModel):
    accion: Literal["REVISAR","RESOLVER"]
    respuesta: str | None = Field(default=None,max_length=1500)

@router.get("/pedidos/{pedido_id}/reclamos")
def mis_reclamos(pedido_id:int,response:Response,rol:Rol="CLIENTE",pagina:int=Query(1,ge=1,le=100000),
    limite:int=Query(20,ge=1,le=50),db:Session=Depends(get_db),usuario=Depends(get_current_user)):
    response.headers["Cache-Control"]="private, no-store"
    return servicio.lista_propia(db,pedido_id,usuario.id,rol,pagina,limite)

@router.post("/pedidos/{pedido_id}/reclamos",status_code=201)
def alta(pedido_id:int,datos:Alta,response:Response,db:Session=Depends(get_db),usuario=Depends(get_current_user)):
    response.headers["Cache-Control"]="private, no-store"
    return servicio.crear(db,pedido_id,usuario.id,datos.rol,datos.motivo,datos.descripcion)

@router.get("/admin/soporte")
def bandeja(response:Response,estado:Literal["PENDIENTES","ABIERTA","EN_REVISION","RESUELTA","TODAS"]="PENDIENTES",
    pagina:int=Query(1,ge=1,le=100000),limite:int=Query(25,ge=1,le=100),pedido_id:int|None=Query(None,gt=0),
    db:Session=Depends(get_db),usuario=Depends(get_current_super_admin)):
    response.headers["Cache-Control"]="private, no-store"
    return servicio.lista_admin(db,estado,pagina,limite,pedido_id)

@router.patch("/admin/soporte/{reclamo_id}")
def decision(reclamo_id:int,datos:Decision,response:Response,db:Session=Depends(get_db),usuario=Depends(get_current_super_admin)):
    response.headers["Cache-Control"]="private, no-store"
    return servicio.actualizar(db,reclamo_id,usuario.id,datos.accion,datos.respuesta)
