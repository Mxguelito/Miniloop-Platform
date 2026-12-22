from sqlalchemy import ForeignKey, LargeBinary, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from database import Base

class ArchivoLiquidacion(Base):
    __tablename__ = "archivos_liquidaciones"
    __table_args__ = (UniqueConstraint("liquidacion_id", "origen", "origen_id", name="uq_archivo_liquidacion_origen"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    liquidacion_id: Mapped[int] = mapped_column(ForeignKey("liquidaciones.id"), index=True)
    origen: Mapped[str] = mapped_column(String(20))
    origen_id: Mapped[int]
    unidad_id: Mapped[int | None]
    tipo: Mapped[str] = mapped_column(String(100))
    sha256: Mapped[str] = mapped_column(String(64))
    contenido: Mapped[bytes] = mapped_column(LargeBinary, deferred=True)
