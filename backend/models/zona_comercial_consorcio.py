from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class ZonaComercialConsorcio(Base):
    """Configuración opcional de descubrimiento, sin relaciones con vecinos."""

    __tablename__ = "zonas_comerciales_consorcios"

    consorcio_id: Mapped[int] = mapped_column(
        ForeignKey("consorcios.id", name="fk_zcc_consorcio"), primary_key=True
    )
    zona_id: Mapped[int] = mapped_column(
        ForeignKey("zonas.id", name="fk_zcc_zona"), nullable=False
    )
