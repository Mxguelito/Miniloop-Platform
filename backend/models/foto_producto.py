from sqlalchemy import ForeignKey, LargeBinary
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class FotoProducto(Base):
    __tablename__ = "fotos_producto"

    producto_id: Mapped[int] = mapped_column(ForeignKey("productos.id", ondelete="CASCADE"), primary_key=True)
    contenido: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
