from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, selectinload

from models.pedido import Pedido
from models.pedido_item import PedidoItem


class PedidoRepository:

    def __init__(self, db: Session):
        self.db = db

    # =========================
    # CREAR PEDIDO
    # =========================

    def crear_pedido(
        self,
        usuario_id: int,
        comercio_id: int,
        tipo_entrega: str
    ) -> Pedido:

        pedido = Pedido(
            usuario_id=usuario_id,
            comercio_id=comercio_id,
            tipo_entrega=tipo_entrega,
            estado="PENDIENTE",
            total=0
        )

        self.db.add(pedido)
        self.db.flush()

        return pedido

    # =========================
    # CREAR ITEM
    # =========================

    def crear_item(
        self,
        pedido_id: int,
        producto_id: int,
        cantidad: int,
        precio_unitario,
        subtotal
    ) -> PedidoItem:

        item = PedidoItem(
            pedido_id=pedido_id,
            producto_id=producto_id,
            cantidad=cantidad,
            precio_unitario=precio_unitario,
            subtotal=subtotal
        )

        self.db.add(item)

        return item

    # =========================
    # BUSCAR PEDIDO COMPLETO
    # =========================

    def buscar_por_id(
        self,
        pedido_id: int,
        bloquear: bool = False
    ) -> Pedido | None:

        consulta = (
            self.db.query(Pedido)
            .options(
                selectinload(Pedido.usuario),
                selectinload(Pedido.comercio),
                selectinload(Pedido.items)
                .selectinload(PedidoItem.producto)
            )
            .filter(Pedido.id == pedido_id)
        )
        if bloquear:
            consulta = consulta.with_for_update().populate_existing()
        return consulta.first()

    # =========================
    # PEDIDOS DEL CLIENTE
    # =========================

    def listar_por_usuario(
        self,
        usuario_id: int
    ) -> list[Pedido]:

        return (
            self.db.query(Pedido)
            .options(
                selectinload(Pedido.usuario),
                selectinload(Pedido.comercio)
            )
            .filter(
                Pedido.usuario_id == usuario_id
            )
            .order_by(
                Pedido.id.desc()
            )
            .all()
        )

    def resumen_logros_usuario(self, usuario_id: int) -> dict[str, int]:
        # Una consulta agregada, sin cargar pedidos, importes ni relaciones.
        stmt = select(
            func.count(Pedido.id).label("compras_entregadas"),
            func.count(func.distinct(Pedido.comercio_id)).label("comercios_distintos"),
            func.count(case((Pedido.tipo_entrega == "RETIRO", 1))).label("retiros"),
            func.count(case((Pedido.tipo_entrega == "DELIVERY", 1))).label("delivery"),
        ).where(Pedido.usuario_id == usuario_id, Pedido.estado == "ENTREGADO")
        return dict(self.db.execute(stmt).mappings().one())

    # =========================
    # PEDIDOS DEL COMERCIO
    # =========================

    def listar_por_comercio(
        self,
        comercio_id: int
    ) -> list[Pedido]:

        return (
            self.db.query(Pedido)
            .options(
                selectinload(Pedido.usuario),
                selectinload(Pedido.comercio)
            )
            .filter(
                Pedido.comercio_id == comercio_id
            )
            .order_by(
                Pedido.id.desc()
            )
            .all()
        )

    # =========================
    # GUARDAR CAMBIOS
    # =========================

    def guardar(self):
        self.db.commit()