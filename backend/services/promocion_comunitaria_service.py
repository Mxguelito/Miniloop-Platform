from datetime import timedelta

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.comercio import Comercio
from models.promocion_comunitaria import PromocionComunitaria
from models.zona import Zona
from repositories.comercio_repository import ComercioRepository
from schemas.promocion_comunitaria import PromocionCreate
from services.venta_presencial_service import ahora, fecha_local


class PromocionComunitariaService:
    def __init__(self, db: Session):
        self.db = db

    def _comercio(self, comercio_id: int, usuario_id: int, bloquear: bool = False):
        if not ComercioRepository(self.db).es_propietario(comercio_id, usuario_id):
            raise HTTPException(403, "Solo el propietario del comercio puede gestionar sus promociones")
        consulta = select(Comercio).where(Comercio.id == comercio_id)
        if bloquear:
            consulta = consulta.with_for_update().execution_options(populate_existing=True)
        comercio = self.db.scalar(consulta)
        if comercio is None:
            raise HTTPException(404, "Comercio no encontrado")
        return comercio

    def obtener(self, comercio_id: int, usuario_id: int):
        self._comercio(comercio_id, usuario_id)
        return self.db.get(PromocionComunitaria, comercio_id)

    def publicar(self, comercio_id: int, usuario_id: int, data: PromocionCreate):
        hoy = fecha_local(ahora())
        if (data.hasta < hoy or data.desde > data.hasta
                or data.hasta - data.desde > timedelta(days=89)
                or data.hasta > hoy + timedelta(days=89)):
            raise HTTPException(422, "Elegí una vigencia de hasta 90 días, que no haya vencido")
        try:
            comercio = self._comercio(comercio_id, usuario_id, bloquear=True)
            zona = self.db.get(Zona, comercio.zona_id) if comercio.zona_id is not None else None
            if comercio.estado != "ACTIVO" or zona is None or zona.estado != "ACTIVA":
                raise HTTPException(409, "El comercio necesita estar activo y pertenecer a una zona activa")
            promocion = self.db.get(PromocionComunitaria, comercio_id)
            if promocion is None:
                promocion = PromocionComunitaria(comercio_id=comercio_id, version=1)
                self.db.add(promocion)
            elif any(getattr(promocion, campo) != valor for campo, valor in data.model_dump().items()):
                promocion.version += 1
            for campo, valor in data.model_dump().items():
                setattr(promocion, campo, valor)
            promocion.publicada = True
            promocion.actualizado_en = ahora()
            self.db.commit()
            self.db.refresh(promocion)
            return promocion
        except Exception:
            self.db.rollback()
            raise

    def pausar(self, comercio_id: int, usuario_id: int):
        try:
            self._comercio(comercio_id, usuario_id, bloquear=True)
            promocion = self.db.get(PromocionComunitaria, comercio_id)
            if promocion is None:
                raise HTTPException(404, "No hay una promoción registrada")
            promocion.publicada = False
            promocion.actualizado_en = ahora()
            self.db.commit()
            self.db.refresh(promocion)
            return promocion
        except Exception:
            self.db.rollback()
            raise
