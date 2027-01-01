from services.auditoria_admin_service import registrar_accion_consorcio
from io import BytesIO

from fastapi import HTTPException
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.comprobante_expensa import ComprobanteExpensa
from models.expensa import Expensa
from models.unidad import Unidad
from repositories.consorcio_repository import ConsorcioRepository
from services.suscripcion_service import SuscripcionService

MAX_BYTES = 5 * 1024 * 1024


def validar_archivo(data: bytes) -> tuple[bytes, str]:
    if not data or len(data) > MAX_BYTES:
        raise HTTPException(413, "El archivo debe tener entre 1 byte y 5 MB.")
    if data.startswith(b"%PDF-") and b"%%EOF" in data[-2048:]:
        return data, "application/pdf"
    try:
        with Image.open(BytesIO(data), formats=("JPEG", "PNG")) as image:
            if image.format not in {"JPEG", "PNG"} or image.width * image.height > 16_000_000:
                raise ValueError()
            image = ImageOps.exif_transpose(image).convert("RGB")
            image.thumbnail((2000, 2000))
            output = BytesIO()
            image.save(output, "JPEG", quality=90)
            return output.getvalue(), "image/jpeg"
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise HTTPException(422, "Adjuntá un PDF, JPG o PNG válido.") from None


class ComprobanteExpensaService:
    def __init__(self, db: Session):
        self.db = db
        self.consorcios = ConsorcioRepository(db)

    def verificar_acceso(self, consorcio_id, expensa_id, usuario, *, bloquear=False):
        if not self.consorcios.es_miembro(consorcio_id, usuario.id):
            raise HTTPException(403, "No pertenecés al consorcio.")
        SuscripcionService(self.db).validar_acceso(consorcio_id)
        query = select(Expensa).join(Unidad, Expensa.unidad_id == Unidad.id).where(
            Expensa.id == expensa_id, Unidad.consorcio_id == consorcio_id
        )
        if bloquear:
            query = query.with_for_update(of=Expensa)
        expensa = self.db.execute(query).scalar_one_or_none()
        if expensa is None:
            raise HTTPException(404, "Expensa no encontrada.")
        if not self.consorcios.es_administrador(consorcio_id, usuario.id):
            if self.consorcios.obtener_unidad_usuario(consorcio_id, usuario.id) != expensa.unidad_id:
                raise HTTPException(403, "No tenés acceso a esta expensa.")
        return expensa

    def cargar(self, consorcio_id, expensa_id, usuario, data):
        expensa = self.verificar_acceso(consorcio_id, expensa_id, usuario, bloquear=True)
        if expensa.estado != "PENDIENTE":
            raise HTTPException(409, "La expensa no está pendiente.")
        existente = self.db.execute(select(ComprobanteExpensa.id).where(
            ComprobanteExpensa.expensa_id == expensa_id,
            ComprobanteExpensa.estado == "EN_REVISION"
        )).scalar_one_or_none()
        if existente is not None:
            raise HTTPException(409, "Ya existe un comprobante en revisión.")
        archivo, tipo = validar_archivo(data)
        comprobante = ComprobanteExpensa(expensa_id=expensa_id, usuario_id=usuario.id,
                                       archivo=archivo, tipo_archivo=tipo, estado="EN_REVISION")
        self.db.add(comprobante)
        self.db.flush()
        registrar_accion_consorcio(self.db, usuario.id, "COMPROBANTE_CARGADO", comprobante.id, consorcio_id)
        self.db.commit()
        self.db.refresh(comprobante)
        return comprobante

    def listar(self, consorcio_id, expensa_id, usuario):
        self.verificar_acceso(consorcio_id, expensa_id, usuario)
        return self.db.scalars(select(ComprobanteExpensa).where(
            ComprobanteExpensa.expensa_id == expensa_id
        ).order_by(ComprobanteExpensa.id.desc())).all()

    def obtener(self, consorcio_id, expensa_id, comprobante_id, usuario):
        self.verificar_acceso(consorcio_id, expensa_id, usuario)
        comprobante = self.db.execute(select(ComprobanteExpensa).where(
            ComprobanteExpensa.id == comprobante_id,
            ComprobanteExpensa.expensa_id == expensa_id
        )).scalar_one_or_none()
        if comprobante is None:
            raise HTTPException(404, "Comprobante no encontrado.")
        return comprobante


    def revisar(self, consorcio_id, expensa_id, comprobante_id, usuario, aprobar, motivo=None):
        from datetime import datetime, timezone
        from services.expensa_service import ExpensaService

        if not self.consorcios.es_administrador(consorcio_id, usuario.id):
            raise HTTPException(403, "Solo el administrador puede revisar comprobantes.")
        try:
            expensa = self.verificar_acceso(consorcio_id, expensa_id, usuario, bloquear=True)
            comprobante = self.db.execute(select(ComprobanteExpensa).where(
                ComprobanteExpensa.id == comprobante_id,
                ComprobanteExpensa.expensa_id == expensa_id
            ).with_for_update()).scalar_one_or_none()
            if comprobante is None:
                raise HTTPException(404, "Comprobante no encontrado.")
            if comprobante.estado != "EN_REVISION" or expensa.estado != "PENDIENTE":
                raise HTTPException(409, "El comprobante ya no puede revisarse.")
            if aprobar:
                ExpensaService(self.db).registrar_pago(
                    consorcio_id, expensa_id, usuario, comprobante_id=comprobante_id
                )
            else:
                motivo = (motivo or "").strip()
                if not motivo or len(motivo) > 500:
                    raise HTTPException(422, "Indicá un motivo de rechazo de hasta 500 caracteres.")
                comprobante.estado = "RECHAZADO"
                comprobante.motivo_rechazo = motivo
                comprobante.revisado_por = usuario.id
                comprobante.revisado_en = datetime.now(timezone.utc)
                registrar_accion_consorcio(self.db, usuario.id, "COMPROBANTE_RECHAZADO", comprobante.id, consorcio_id)
                self.db.commit()
            self.db.refresh(comprobante)
            return comprobante
        except Exception:
            self.db.rollback()
            raise

