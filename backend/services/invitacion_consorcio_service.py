from services.auditoria_admin_service import registrar_accion_consorcio
import secrets
import string

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.invitacion_consorcio import InvitacionConsorcio
from models.usuario import Usuario
from models.consorcio import Consorcio

from repositories.consorcio_repository import ConsorcioRepository
from repositories.invitacion_consorcio_repository import (
    InvitacionConsorcioRepository,
)

from services.suscripcion_service import SuscripcionService


class InvitacionConsorcioService:

    def __init__(self, db: Session):

     self.db = db

     self.repository = InvitacionConsorcioRepository(db)
     self.consorcio_repository = ConsorcioRepository(db)
     self.suscripcion_service = SuscripcionService(db)

    # =========================
    # GENERAR CODIGO
    # =========================

    def _generar_codigo(self) -> str:

        caracteres = (
            string.ascii_uppercase
            + string.digits
        )

        return "".join(
            secrets.choice(caracteres)
            for _ in range(6)
        )

    # =========================
    # CREAR INVITACION
    # =========================

    def crear(
        self,
        consorcio_id: int,
        usuario: Usuario
    ) -> InvitacionConsorcio:

        es_administrador = (
            self.consorcio_repository.es_administrador(
                consorcio_id,
                usuario.id
            )
        )

        if not es_administrador:

            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    "No tenés permisos para generar "
                    "invitaciones en este consorcio"
                )
            )

        self.suscripcion_service.validar_acceso(
         consorcio_id
)

        codigo = self._generar_codigo()

        return self.repository.crear(
            consorcio_id=consorcio_id,
            creada_por=usuario.id,
            codigo=codigo
        )

    # =========================
    # UNIRSE AL CONSORCIO
    # =========================

    def unirse(
        self,
        codigo: str,
        usuario: Usuario
    ) -> Consorcio:

        codigo_limpio = codigo.strip().upper()

        try:

            # Bloquear invitacion durante la transaccion

            invitacion = (
                self.repository.buscar_por_codigo(
                    codigo_limpio,
                    bloquear=True
                )
            )

            # Validar existencia

            if not invitacion:

                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Código de invitación inválido"
                )

            # Validar disponibilidad

            if invitacion.estado != "ACTIVA":

                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="La invitación ya no está disponible"
                )

            # Validar membresia existente

            if self.consorcio_repository.es_miembro(
                invitacion.consorcio_id,
                usuario.id
            ):

                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Ya pertenecés a este consorcio"
                )

            self.suscripcion_service.validar_acceso(
                 invitacion.consorcio_id
                 )

            # Agregar miembro sin confirmar transaccion

            self.consorcio_repository.agregar_miembro(
                consorcio_id=invitacion.consorcio_id,
                usuario_id=usuario.id,
                confirmar=False
            )

            # Consumir invitacion sin confirmar transaccion

            self.repository.marcar_como_usada(
                invitacion,
                confirmar=False
            )

            # Obtener consorcio

            consorcio = (
                self.consorcio_repository.buscar_para_usuario(
                    invitacion.consorcio_id,
                    usuario.id
                )
            )

            if not consorcio:

                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Consorcio no encontrado"
                )

            # Confirmar todas las operaciones juntas

            registrar_accion_consorcio(self.db, usuario.id, "MIEMBRO_INCORPORADO", usuario.id, invitacion.consorcio_id)
            self.db.commit()

            return consorcio

        except Exception:

            # Revertir operaciones y liberar bloqueo

            self.db.rollback()

            raise
