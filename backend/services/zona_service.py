from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from schemas.zona import ZonaCreate

from models.zona import Zona
from services.auditoria_admin_service import registrar_accion_admin
from repositories.zona_repository import ZonaRepository


class ZonaService:

    def __init__(self, db: Session):
        self.db = db
        self.repository = ZonaRepository(db)

    # =========================
    # LISTAR ZONAS ACTIVAS
    # =========================

    def listar_activas(self) -> list[Zona]:
        return self.repository.listar_activas()

    def listar_todas(self) -> list[Zona]:
        return list(self.db.scalars(select(Zona).order_by(Zona.nombre, Zona.id)))

    def crear(self, data: ZonaCreate, actor_id: int) -> Zona:
        # Only platform administrators can create a coverage area. Serialize
        # the rare writes to avoid case-insensitive duplicate names.
        try:
            if self.db.get_bind().dialect.name == "postgresql":
                self.db.execute(select(func.pg_advisory_xact_lock(918247316)))
            existente = self.db.scalar(select(Zona).where(func.lower(Zona.nombre) == data.nombre.lower()))
            if existente is not None:
                raise HTTPException(409, "Ya existe una zona con ese nombre")
            zona = Zona(nombre=data.nombre, estado="ACTIVA")
            self.db.add(zona)
            self.db.flush()
            registrar_accion_admin(self.db, actor_id, "ZONA_CREAR", zona.id)
            self.db.commit()
            self.db.refresh(zona)
            return zona
        except IntegrityError:
            self.db.rollback()
            raise HTTPException(409, "Ya existe una zona con ese nombre")
        except Exception:
            self.db.rollback()
            raise
