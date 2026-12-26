from datetime import UTC, datetime

from sqlalchemy import DateTime, ForeignKey, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class AceptacionContratoPiloto(Base):
    __tablename__ = "aceptacion_contrato_piloto"
    __table_args__ = (
        UniqueConstraint("consorcio_id", "usuario_id", "version", name="uq_contrato_piloto_actor_version"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    referencia: Mapped[str] = mapped_column(String(36), unique=True)
    consorcio_id: Mapped[int] = mapped_column(ForeignKey("consorcios.id"))
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    version: Mapped[str] = mapped_column(String(40))
    titulo: Mapped[str] = mapped_column(String(150))
    texto: Mapped[str] = mapped_column(Text())
    sha256: Mapped[str] = mapped_column(String(64))
    creado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), server_default=func.now(),
    )
