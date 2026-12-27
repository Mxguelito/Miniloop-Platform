from sqlalchemy.orm import Session
from services.auditoria_admin_service import registrar_accion_consorcio

from models.invitacion_consorcio import InvitacionConsorcio


class InvitacionConsorcioRepository:

    def __init__(self, db: Session):
        self.db = db

    # =========================
    # CREAR INVITACION
    # =========================

    def crear(
        self,
        consorcio_id: int,
        creada_por: int,
        codigo: str
    ) -> InvitacionConsorcio:

        invitacion = InvitacionConsorcio(
            consorcio_id=consorcio_id,
            creada_por=creada_por,
            codigo=codigo,
            estado="ACTIVA"
        )

        self.db.add(invitacion)
        self.db.flush()
        registrar_accion_consorcio(self.db, creada_por, "INVITACION_CREADA", invitacion.id, consorcio_id)
        self.db.commit()
        self.db.refresh(invitacion)

        return invitacion

    # =========================
    # BUSCAR POR CODIGO
    # =========================

    def buscar_por_codigo(
        self,
        codigo: str,
        bloquear: bool = False
    ) -> InvitacionConsorcio | None:

        consulta = (
            self.db.query(InvitacionConsorcio)
            .filter(
                InvitacionConsorcio.codigo == codigo
            )
        )

        if bloquear:
            consulta = consulta.with_for_update()

        return consulta.first()

    # =========================
    # MARCAR COMO USADA
    # =========================

    def marcar_como_usada(
        self,
        invitacion: InvitacionConsorcio,
        confirmar: bool = True
    ) -> InvitacionConsorcio:

        invitacion.estado = "USADA"

        if confirmar:
            self.db.commit()
            self.db.refresh(invitacion)
        else:
            self.db.flush()

        return invitacion
