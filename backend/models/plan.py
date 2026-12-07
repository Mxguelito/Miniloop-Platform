
from decimal import Decimal

from sqlalchemy import Boolean, CheckConstraint, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class Plan(Base):
    __tablename__ = "planes"

    __table_args__ = (
        CheckConstraint(
            "precio_mensual > 0",
            name="ck_planes_precio_positivo",
        ),
        CheckConstraint(
            "limite_unidades > 0",
            name="ck_planes_limite_positivo",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    codigo: Mapped[str] = mapped_column(
        String(30),
        unique=True,
        nullable=False
    )

    nombre: Mapped[str] = mapped_column(
        String(80),
        nullable=False
    )

    precio_mensual: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )

    moneda: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        default="ARS"
    )

    limite_unidades: Mapped[int] = mapped_column(
        nullable=False
    )

    activo: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True
    )
