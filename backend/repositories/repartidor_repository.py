from services.auditoria_admin_service import registrar_accion_admin
from sqlalchemy.orm import Session

from models.repartidor import Repartidor
from models.entrega import Entrega
from models.usuario import Usuario
from models.usuario_comercio import UsuarioComercio
from sqlalchemy import select

ESTADOS_FINALES_ENTREGA = {"ENTREGADO", "CANCELADA", "CANCELADO", "DEVUELTO", "CONVERTIDA_A_RETIRO"}


class RepartidorRepository:

    def __init__(self, db: Session):
        self.db = db

    # =========================
    # CREAR PERFIL REPARTIDOR
    # =========================

    def crear(
        self,
        usuario_id: int,
        zona_id: int,
        transporte: str
    ) -> Repartidor:

        repartidor = Repartidor(
            usuario_id=usuario_id,
            zona_id=zona_id,
            transporte=transporte,
            disponibilidad="NO_DISPONIBLE",
            estado="ACTIVO"
        )

        self.db.add(repartidor)
        self.db.flush()
        registrar_accion_admin(self.db, usuario_id, "DELIVERY_PERFIL_CREADO", repartidor.id)
        self.db.commit()
        self.db.refresh(repartidor)

        return repartidor

    # =========================
    # BUSCAR POR USUARIO
    # =========================

    def buscar_por_usuario(
        self,
        usuario_id: int
    ) -> Repartidor | None:

        return (
            self.db.query(Repartidor)
            .filter(
                Repartidor.usuario_id == usuario_id
            )
            .first()
        )

    # =========================
    # BUSCAR POR ID
    # =========================

    def buscar_por_id(
        self,
        repartidor_id: int
    ) -> Repartidor | None:

        return (
            self.db.query(Repartidor)
            .filter(
                Repartidor.id == repartidor_id
            )
            .first()
        )

        # =========================
    # ACTUALIZAR DISPONIBILIDAD
    # =========================

    def actualizar_disponibilidad(
        self,
        repartidor: Repartidor,
        disponibilidad: str
    ) -> Repartidor:

        repartidor.disponibilidad = disponibilidad
        accion = "DELIVERY_JORNADA_INICIADA" if disponibilidad == "DISPONIBLE" else "DELIVERY_JORNADA_TERMINADA"
        registrar_accion_admin(self.db, repartidor.usuario_id, accion, repartidor.id)
        self.db.commit()
        self.db.refresh(repartidor)

        return repartidor

    def existe_disponible_en_zona(self, zona_id: int, cliente_id: int, comercio_id: int) -> bool:
        # Disponibilidad real de negocio: excluye comprador, propietario y usuarios inactivos.
        propietario = select(UsuarioComercio.usuario_id).where(
            UsuarioComercio.usuario_id == Repartidor.usuario_id,
            UsuarioComercio.comercio_id == comercio_id, UsuarioComercio.rol == "PROPIETARIO"
        ).exists()
        activa = select(Entrega.id).where(Entrega.repartidor_id == Repartidor.id,
            Entrega.estado.notin_(ESTADOS_FINALES_ENTREGA)).exists()
        return self.db.scalar(select(Repartidor.id).join(Usuario, Usuario.id == Repartidor.usuario_id).where(
            Repartidor.zona_id == zona_id, Repartidor.estado == "ACTIVO", Usuario.estado == "ACTIVO",
            Repartidor.disponibilidad == "DISPONIBLE", Repartidor.usuario_id != cliente_id,
            ~propietario, ~activa).limit(1)) is not None

    def buscar_por_usuario_para_aceptar(
    self,
    usuario_id: int
):
     return (
        self.db.query(Repartidor)
        .filter(
            Repartidor.usuario_id == usuario_id
        )
        .with_for_update().populate_existing()
        .first()
    )