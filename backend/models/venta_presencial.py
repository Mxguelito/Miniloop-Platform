from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, DateTime, ForeignKey, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


class VentaPresencial(Base):
    __tablename__ = "ventas_presenciales"
    __table_args__ = (
        UniqueConstraint("comercio_id", "operacion_id", name="uq_venta_operacion"),
        CheckConstraint("total > 0", name="chk_venta_total"),
    )
    id: Mapped[int] = mapped_column(primary_key=True)
    comercio_id: Mapped[int] = mapped_column(ForeignKey("comercios.id"), index=True)
    registrado_por: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    operacion_id: Mapped[str] = mapped_column(String(36))
    fecha: Mapped[date] = mapped_column(Date, index=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    medio_pago: Mapped[str] = mapped_column(String(20))
    total: Mapped[Decimal] = mapped_column(Numeric(12, 2))
    anulado_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    anulado_por: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id"))
    motivo_anulacion: Mapped[str | None] = mapped_column(String(300))
    items: Mapped[list["VentaPresencialItem"]] = relationship(back_populates="venta", order_by="VentaPresencialItem.id")


class VentaPresencialItem(Base):
    __tablename__ = "ventas_presenciales_items"
    __table_args__ = (CheckConstraint("cantidad > 0 AND precio_unitario > 0", name="chk_venta_item_importes"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    venta_id: Mapped[int] = mapped_column(ForeignKey("ventas_presenciales.id"), index=True)
    producto_id: Mapped[int] = mapped_column(ForeignKey("productos.id"))
    nombre: Mapped[str] = mapped_column(String(120))
    cantidad: Mapped[int]
    precio_unitario: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    venta: Mapped[VentaPresencial] = relationship(back_populates="items")
