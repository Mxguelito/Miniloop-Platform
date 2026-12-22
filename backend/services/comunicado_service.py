from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.usuario import Usuario

from repositories.comunicado_repository import ComunicadoRepository
from repositories.consorcio_repository import ConsorcioRepository

from schemas.comunicado import ComunicadoCreate

from services.suscripcion_service import SuscripcionService


class ComunicadoService:

    def __init__(self, db: Session):
        self.db = db
        self.repository = ComunicadoRepository(db)
        self.consorcio_repository = ConsorcioRepository(db)
        self.suscripcion_service = SuscripcionService(db)

    # =========================
    # PUBLICAR COMUNICADO
    # =========================

    def crear(
        self,
        consorcio_id: int,
        data: ComunicadoCreate,
        usuario: Usuario
    ):

        # Solo un administrador puede publicar
        if not self.consorcio_repository.es_administrador(
            consorcio_id,
            usuario.id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo un administrador puede publicar comunicados"
            )

        # Validar suscripción
        self.suscripcion_service.validar_acceso(
            consorcio_id
        )

        return self.repository.crear(
            consorcio_id=consorcio_id,
            autor_id=usuario.id,
            titulo=data.titulo,
            mensaje=data.mensaje,
            categoria=data.categoria,
            importante=data.importante
        )

    # =========================
    # VER COMUNICADOS
    # =========================

    def listar(
        self,
        consorcio_id: int,
        usuario: Usuario
    ):

        # Tiene que pertenecer al consorcio
        if not self.consorcio_repository.es_miembro(
            consorcio_id,
            usuario.id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No pertenecés a este consorcio"
            )

        # Validar suscripción
        self.suscripcion_service.validar_acceso(
            consorcio_id
        )

        return self.repository.listar_por_consorcio(
            consorcio_id
        )

    def _validar_lector(self, consorcio_id, usuario):
        if not self.consorcio_repository.es_miembro(consorcio_id, usuario.id):
            raise HTTPException(403, "No pertenecés a este consorcio")
        self.suscripcion_service.validar_acceso(consorcio_id)

    def listar_lecturas(self, consorcio_id, usuario):
        self._validar_lector(consorcio_id, usuario)
        return self.repository.listar_lecturas(consorcio_id, usuario.id)

    def confirmar_lectura(self, consorcio_id, comunicado_id, usuario):
        self._validar_lector(consorcio_id, usuario)
        if not self.repository.confirmar_lectura(consorcio_id, comunicado_id, usuario.id):
            raise HTTPException(404, "Comunicado no encontrado")
        return {"leido": True}

    def modificar(self, consorcio_id, comunicado_id, usuario, data=None):
        if not self.consorcio_repository.es_administrador(consorcio_id, usuario.id):
            raise HTTPException(403, "Solo un administrador puede gestionar comunicados")
        self.suscripcion_service.validar_acceso(consorcio_id)
        comunicado = self.repository.modificar(consorcio_id, comunicado_id, data)
        if comunicado is None:
            raise HTTPException(404, "Comunicado no encontrado")
        return comunicado
