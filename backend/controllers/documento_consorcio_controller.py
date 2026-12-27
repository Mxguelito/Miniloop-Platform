from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session
from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.documento_consorcio import DocumentoResponse, CategoriaDocumento, HistorialDocumentosResponse
from services.documento_consorcio_service import DocumentoConsorcioService, MAX_BYTES

router = APIRouter(prefix="/consorcios/{consorcio_id}/documentos", tags=["Documentos"])


@router.get("", response_model=list[DocumentoResponse])
def listar(consorcio_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return DocumentoConsorcioService(db).listar(consorcio_id, usuario)


@router.get("/historial", response_model=HistorialDocumentosResponse)
def historial(consorcio_id: int, antes: int | None = Query(None, gt=0), db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return DocumentoConsorcioService(db).historial(consorcio_id, usuario, antes)


@router.post("", response_model=DocumentoResponse, status_code=201)
def publicar(consorcio_id: int, titulo: str = Form(...), categoria: CategoriaDocumento = Form(...), archivo: UploadFile = File(...), db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return DocumentoConsorcioService(db).publicar(consorcio_id, usuario, titulo, categoria, archivo.file.read(MAX_BYTES + 1))


@router.get("/{documento_id}/archivo")
def descargar(consorcio_id: int, documento_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    documento = DocumentoConsorcioService(db).obtener(consorcio_id, documento_id, usuario)
    return Response(documento.archivo, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="documento-{documento_id}.pdf"', "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"})


@router.delete("/{documento_id}", status_code=204)
def eliminar(consorcio_id: int, documento_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    DocumentoConsorcioService(db).eliminar(consorcio_id, documento_id, usuario)
    return Response(status_code=204)
