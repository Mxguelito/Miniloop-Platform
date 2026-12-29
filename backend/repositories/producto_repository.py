from services.auditoria_admin_service import registrar_accion_admin
from decimal import Decimal

from sqlalchemy.orm import Session

from models.producto import Producto


class ProductoRepository:

    def __init__(self, db: Session):
        self.db = db

    def crear(
        self,
        comercio_id: int,
        nombre: str,
        precio: Decimal,
        stock: int,
        detalles: dict | None = None,
        *, actor_id: int
    ) -> Producto:

        producto = Producto(
            comercio_id=comercio_id,
            nombre=nombre,
            precio=precio,
            stock=stock,
            estado="ACTIVO",
            **(detalles or {})
        )

        self.db.add(producto)
        self.db.flush()
        registrar_accion_admin(self.db, actor_id, "PRODUCTO_CREADO", producto.id)
        self.db.commit()
        self.db.refresh(producto)

        return producto

    def listar_por_comercio(
        self,
        comercio_id: int
    ) -> list[Producto]:

        return (
            self.db.query(Producto)
            .filter(Producto.comercio_id == comercio_id)
            .all()
        )

    def buscar_por_id(
        self,
        producto_id: int
    ) -> Producto | None:

        return (
            self.db.query(Producto)
            .filter(Producto.id == producto_id)
            .with_for_update()
            .first()
        )

    def actualizar(
        self,
        producto: Producto,
        nombre: str,
        precio: Decimal,
        stock: int,
        detalles: dict | None = None,
        *, actor_id: int
    ) -> Producto:

        producto.nombre = nombre
        producto.precio = precio
        producto.stock = stock
        for campo, valor in (detalles or {}).items():
            setattr(producto, campo, valor)

        if self.db.is_modified(producto):
            registrar_accion_admin(self.db, actor_id, "PRODUCTO_ACTUALIZADO", producto.id)
        self.db.commit()
        self.db.refresh(producto)

        return producto

    def desactivar(
        self,
        producto: Producto, *, actor_id: int
    ) -> Producto:

        producto.estado = "INACTIVO"
        registrar_accion_admin(self.db, actor_id, "PRODUCTO_DESACTIVADO", producto.id)

        self.db.commit()
        self.db.refresh(producto)

        return producto