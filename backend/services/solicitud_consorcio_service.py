from fastapi import HTTPException
from sqlalchemy import select
from models.solicitud_consorcio import SolicitudConsorcio
from repositories.consorcio_repository import ConsorcioRepository
from services.suscripcion_service import SuscripcionService


class SolicitudConsorcioService:
    def __init__(self, db):
        self.db = db
        self.consorcios = ConsorcioRepository(db)

    def acceso(self, consorcio_id, usuario):
        if not self.consorcios.es_miembro(consorcio_id, usuario.id):
            raise HTTPException(403, "No pertenecés a este consorcio")
        SuscripcionService(self.db).validar_acceso(consorcio_id)
        return self.consorcios.es_administrador(consorcio_id, usuario.id)

    def listar(self, consorcio_id, usuario):
        admin = self.acceso(consorcio_id, usuario)
        query = select(SolicitudConsorcio).where(SolicitudConsorcio.consorcio_id == consorcio_id)
        if not admin:
            query = query.where(SolicitudConsorcio.usuario_id == usuario.id)
        return self.db.scalars(query.order_by(SolicitudConsorcio.id.desc())).all()

    def crear(self, consorcio_id, usuario, data):
        self.acceso(consorcio_id, usuario)
        solicitud = SolicitudConsorcio(consorcio_id=consorcio_id, usuario_id=usuario.id, **data.model_dump())
        self.db.add(solicitud)
        self.db.commit()
        self.db.refresh(solicitud)
        return solicitud

    def actualizar(self, consorcio_id, solicitud_id, usuario, data):
        if not self.acceso(consorcio_id, usuario):
            raise HTTPException(403, "Solo la administración puede gestionar solicitudes")
        solicitud = self.db.scalar(select(SolicitudConsorcio).where(
            SolicitudConsorcio.id == solicitud_id, SolicitudConsorcio.consorcio_id == consorcio_id
        ).with_for_update())
        if solicitud is None:
            raise HTTPException(404, "Solicitud no encontrada")
        solicitud.estado = data.estado
        solicitud.respuesta = data.respuesta
        solicitud.actualizado_por = usuario.id
        self.db.commit()
        self.db.refresh(solicitud)
        return solicitud
