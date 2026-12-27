"""Read-only scoped operational history, available independently of subscription status."""
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session
from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from repositories.consorcio_repository import ConsorcioRepository
from services.auditoria_admin_service import ACCIONES_CONSORCIO, consultar_auditoria

router = APIRouter(prefix="/consorcios/{consorcio_id}/auditoria", tags=["Auditoría del consorcio"])


@router.get("")
def historial(consorcio_id: int, response: Response, limite: int = Query(25, ge=1, le=100),
              antes_de: int | None = Query(None, gt=0), accion: str | None = Query(None, max_length=50),
              actor_id: int | None = Query(None, gt=0), db: Session = Depends(get_db),
              usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    if not ConsorcioRepository(db).es_administrador(consorcio_id, usuario.id):
        raise HTTPException(403, "Se requiere administración del consorcio")
    if accion is not None and accion not in ACCIONES_CONSORCIO:
        raise HTTPException(422, "Acción de auditoría inválida")
    return consultar_auditoria(db, limite, antes_de, accion, consorcio_id, actor_id)
