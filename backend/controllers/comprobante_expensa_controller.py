from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.comprobante_expensa import ComprobanteExpensaResponse, RevisionComprobante
from services.comprobante_expensa_service import ComprobanteExpensaService, MAX_BYTES

router = APIRouter(prefix="/consorcios/{consorcio_id}/expensas/{expensa_id}/evidencias", tags=["Comprobantes de transferencia"])


@router.post("", response_model=ComprobanteExpensaResponse, status_code=201)
def cargar(consorcio_id: int, expensa_id: int, archivo: UploadFile = File(...),
           db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    return ComprobanteExpensaService(db).cargar(consorcio_id, expensa_id, usuario, archivo.file.read(MAX_BYTES + 1))


@router.get("", response_model=list[ComprobanteExpensaResponse])
def listar(consorcio_id: int, expensa_id: int, db: Session = Depends(get_db),
           usuario: Usuario = Depends(get_current_user)):
    return ComprobanteExpensaService(db).listar(consorcio_id, expensa_id, usuario)


@router.get("/{comprobante_id}/archivo")
def descargar(consorcio_id: int, expensa_id: int, comprobante_id: int,
              db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    comprobante = ComprobanteExpensaService(db).obtener(consorcio_id, expensa_id, comprobante_id, usuario)
    extension = "pdf" if comprobante.tipo_archivo == "application/pdf" else "jpg"
    return Response(comprobante.archivo, media_type=comprobante.tipo_archivo, headers={
        "Content-Disposition": f'attachment; filename="transferencia-{comprobante_id}.{extension}"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
    })


@router.patch("/{comprobante_id}/revision", response_model=ComprobanteExpensaResponse)
def revisar(consorcio_id: int, expensa_id: int, comprobante_id: int,
            data: RevisionComprobante, db: Session = Depends(get_db),
            usuario: Usuario = Depends(get_current_user)):
    return ComprobanteExpensaService(db).revisar(
        consorcio_id, expensa_id, comprobante_id, usuario, data.aprobar, data.motivo
    )
