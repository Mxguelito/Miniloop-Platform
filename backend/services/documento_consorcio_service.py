from services.auditoria_admin_service import registrar_accion_consorcio
from fastapi import HTTPException
from sqlalchemy import select
from models.documento_consorcio import DocumentoConsorcio, EventoDocumentoConsorcio
from repositories.consorcio_repository import ConsorcioRepository
from services.suscripcion_service import SuscripcionService

MAX_BYTES = 5 * 1024 * 1024


class DocumentoConsorcioService:
    def __init__(self, db):
        self.db = db
        self.consorcios = ConsorcioRepository(db)

    def acceso(self, consorcio_id, usuario, admin=False, escritura=False):
        permitido = self.consorcios.es_administrador(consorcio_id, usuario.id) if admin else self.consorcios.es_miembro(consorcio_id, usuario.id)
        if not permitido:
            raise HTTPException(403, "No tenés permisos para esta operación")
        if escritura:
            SuscripcionService(self.db).validar_acceso(consorcio_id)

    def listar(self, consorcio_id, usuario):
        self.acceso(consorcio_id, usuario)
        return self.db.scalars(select(DocumentoConsorcio).where(DocumentoConsorcio.consorcio_id == consorcio_id).order_by(DocumentoConsorcio.id.desc())).all()

    def publicar(self, consorcio_id, usuario, titulo, categoria, archivo):
        self.acceso(consorcio_id, usuario, admin=True, escritura=True)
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
            self.db.flush()
            self.db.add(EventoDocumentoConsorcio(consorcio_id=consorcio_id,
                documento_id=documento.id, actor_id=usuario.id, accion="PUBLICADO"))
            registrar_accion_consorcio(self.db, usuario.id, "DOCUMENTO_PUBLICADO", documento.id, consorcio_id)
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        self.db.refresh(documento)
        return documento

    def obtener(self, consorcio_id, documento_id, usuario, admin=False):
        self.acceso(consorcio_id, usuario, admin, escritura=admin)
        consulta = select(DocumentoConsorcio).where(DocumentoConsorcio.id == documento_id, DocumentoConsorcio.consorcio_id == consorcio_id)
        if admin:
            consulta = consulta.with_for_update()
        documento = self.db.scalar(consulta)
        if documento is None:
            raise HTTPException(404, "Documento no encontrado")
        return documento

    def eliminar(self, consorcio_id, documento_id, usuario):
        documento = self.obtener(consorcio_id, documento_id, usuario, admin=True)
        try:
            self.db.add(EventoDocumentoConsorcio(consorcio_id=consorcio_id,
                documento_id=documento.id, actor_id=usuario.id, accion="ELIMINADO"))
            registrar_accion_consorcio(self.db, usuario.id, "DOCUMENTO_ELIMINADO", documento.id, consorcio_id)
            self.db.delete(documento)
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise

    def historial(self, consorcio_id, usuario, antes=None):
        self.acceso(consorcio_id, usuario, admin=True)
        consulta = select(EventoDocumentoConsorcio).where(
            EventoDocumentoConsorcio.consorcio_id == consorcio_id)
        if antes is not None:
            consulta = consulta.where(EventoDocumentoConsorcio.id < antes)
        filas = self.db.scalars(consulta.order_by(EventoDocumentoConsorcio.id.desc()).limit(51)).all()
        return {"items": filas[:50], "siguiente": filas[49].id if len(filas) > 50 else None}

