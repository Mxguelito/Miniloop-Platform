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
        detalles: dict | None = None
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
        detalles: dict | None = None
    ) -> Producto:

        producto.nombre = nombre
        producto.precio = precio
        producto.stock = stock
        for campo, valor in (detalles or {}).items():
            setattr(producto, campo, valor)

        self.db.commit()
        self.db.refresh(producto)

        return producto

    def desactivar(
        self,
        producto: Producto
    ) -> Producto:

        producto.estado = "INACTIVO"

        self.db.commit()
        self.db.refresh(producto)

        return producto