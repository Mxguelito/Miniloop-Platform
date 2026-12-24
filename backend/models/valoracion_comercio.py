from sqlalchemy import CheckConstraint, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class ValoracionComercio(Base):
    __tablename__ = "valoraciones_comercios"
    __table_args__ = (CheckConstraint("puntuacion BETWEEN 1 AND 5", name="ck_valoraciones_comercios_puntuacion"),)

    # Cada compra admite una única valoración; usuario y comercio provienen del pedido.
    pedido_id: Mapped[int] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"), primary_key=True)
    puntuacion: Mapped[int] = mapped_column(nullable=False)
