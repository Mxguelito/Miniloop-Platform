from datetime import datetime

from sqlalchemy import (
    DateTime,
    ForeignKey,
    LargeBinary,
    String,
    func
)

from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class ComprobanteGasto(Base):

    __tablename__ = "comprobantes_gastos"

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    gasto_id: Mapped[int] = mapped_column(
        ForeignKey(
            "gastos.id",
            name="fk_comprobantes_gastos_gasto",
            ondelete="CASCADE"
        ),
        nullable=False,
        unique=True
    )

    nombre_archivo: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    tipo_contenido: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    contenido: Mapped[bytes] = mapped_column(
        LargeBinary,
        nullable=False
    )

    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )