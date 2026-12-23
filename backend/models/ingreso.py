import models.recargo_expensa

from datetime import date
from decimal import Decimal

from sqlalchemy import Date, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class Ingreso(Base):
    __tablename__ = "ingresos"

    id: Mapped[int] = mapped_column(
        primary_key=True,
    )

    consorcio_id: Mapped[int] = mapped_column(
        ForeignKey(
            "consorcios.id",
            name="fk_ingresos_consorcio",
        ),
        nullable=False,
        index=True,
    )

    concepto: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    monto: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
    )

    fecha: Mapped[date] = mapped_column(
        Date,
        nullable=False,
    )

    tipo: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="MANUAL",
    )


    expensa_id: Mapped[int | None] = mapped_column(ForeignKey("expensas.id"), index=True)
    recargo_id: Mapped[int | None] = mapped_column(ForeignKey("recargos_expensas.id"), index=True)
    operacion_id: Mapped[str | None] = mapped_column(String(36), unique=True)
    registrado_por: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id"))
