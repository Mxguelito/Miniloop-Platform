from fastapi import HTTPException
from sqlalchemy import select
from models.documento_consorcio import DocumentoConsorcio
from repositories.consorcio_repository import ConsorcioRepository
from services.suscripcion_service import SuscripcionService

MAX_BYTES = 5 * 1024 * 1024


class DocumentoConsorcioService:
    def __init__(self, db):
        self.db = db
        self.consorcios = ConsorcioRepository(db)

    def acceso(self, consorcio_id, usuario, admin=False):
        permitido = self.consorcios.es_administrador(consorcio_id, usuario.id) if admin else self.consorcios.es_miembro(consorcio_id, usuario.id)
        if not permitido:
            raise HTTPException(403, "No tenés permisos para esta operación")
        SuscripcionService(self.db).validar_acceso(consorcio_id)

    def listar(self, consorcio_id, usuario):
        self.acceso(consorcio_id, usuario)
        return self.db.scalars(select(DocumentoConsorcio).where(DocumentoConsorcio.consorcio_id == consorcio_id).order_by(DocumentoConsorcio.id.desc())).all()

    def publicar(self, consorcio_id, usuario, titulo, categoria, archivo):
        self.acceso(consorcio_id, usuario, admin=True)
        titulo = titulo.strip()
        if not titulo or len(titulo) > 150:
            raise HTTPException(422, "Título inválido")
        if len(archivo) > MAX_BYTES:
            raise HTTPException(413, "El archivo supera los 5 MB")
        if not archivo.startswith(b"%PDF-") or not archivo.rstrip().endswith(b"%%EOF"):
            raise HTTPException(422, "Seleccioná un PDF válido")
        documento = DocumentoConsorcio(consorcio_id=consorcio_id, autor_id=usuario.id, titulo=titulo, categoria=categoria, archivo=archivo)
        try:
            self.db.add(documento)
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        self.db.refresh(documento)
        return documento

    def obtener(self, consorcio_id, documento_id, usuario, admin=False):
        self.acceso(consorcio_id, usuario, admin)
        documento = self.db.scalar(select(DocumentoConsorcio).where(DocumentoConsorcio.id == documento_id, DocumentoConsorcio.consorcio_id == consorcio_id))
        if documento is None:
            raise HTTPException(404, "Documento no encontrado")
        return documento

    def eliminar(self, consorcio_id, documento_id, usuario):
        documento = self.obtener(consorcio_id, documento_id, usuario, admin=True)
        try:
            self.db.delete(documento)
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
