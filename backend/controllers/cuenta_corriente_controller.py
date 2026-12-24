from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from database import get_db
from dependencies.auth_dependency import get_current_user
from models.usuario import Usuario
from schemas.cuenta_corriente import CuentaCorrienteDetalleResponse, CuentasCorrientesResponse
from services.cuenta_corriente_service import CuentaCorrienteService
from services.cobranzas_service import CobranzasService

router = APIRouter(prefix="/consorcios", tags=["Cuentas corrientes"])


@router.get("/{consorcio_id}/cuentas-corrientes", response_model=CuentasCorrientesResponse)
def listar_cuentas(consorcio_id: int, response: Response, db: Session = Depends(get_db),
                  usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CuentaCorrienteService(db).listar(consorcio_id, usuario.id)


@router.get("/{consorcio_id}/cuentas-corrientes/vencimientos-pendientes")
def periodos_sin_vencimiento(consorcio_id: int, response: Response, db: Session = Depends(get_db),
                             usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CobranzasService(db).periodos_sin_vencimiento(consorcio_id, usuario.id)


@router.get("/{consorcio_id}/cuentas-corrientes/{unidad_id}", response_model=CuentaCorrienteDetalleResponse)
def detalle_cuenta(consorcio_id: int, unidad_id: int, response: Response, db: Session = Depends(get_db),
                   usuario: Usuario = Depends(get_current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    return CuentaCorrienteService(db).detalle(consorcio_id, unidad_id, usuario.id)


from schemas.cuenta_corriente import VencimientoRequest, RecargoRequest, PagoCuentaRequest, AnulacionRequest


@router.post("/{consorcio_id}/cuentas-corrientes/vencimientos")
def registrar_vencimientos(consorcio_id: int, data: VencimientoRequest, db: Session = Depends(get_db),
                           usuario: Usuario = Depends(get_current_user)):
    return CobranzasService(db).vencimiento(consorcio_id, usuario.id, data)


@router.post("/{consorcio_id}/cuentas-corrientes/recargos/vista-previa")
def previsualizar_recargos(consorcio_id: int, data: RecargoRequest, db: Session = Depends(get_db),
                          usuario: Usuario = Depends(get_current_user)):
    return CobranzasService(db).recargos(consorcio_id, usuario.id, data)


@router.post("/{consorcio_id}/cuentas-corrientes/recargos")
def aplicar_recargos(consorcio_id: int, data: RecargoRequest, db: Session = Depends(get_db),
                     usuario: Usuario = Depends(get_current_user)):
    return CobranzasService(db).recargos(consorcio_id, usuario.id, data, confirmar=True)


@router.post("/{consorcio_id}/cuentas-corrientes/expensas/{expensa_id}/pagos")
def pagar_capital(consorcio_id: int, expensa_id: int, data: PagoCuentaRequest, db: Session = Depends(get_db),
                  usuario: Usuario = Depends(get_current_user)):
    return CobranzasService(db).pagar(consorcio_id, usuario.id, expensa_id, data)


@router.post("/{consorcio_id}/cuentas-corrientes/recargos/{recargo_id}/pagos")
def pagar_recargo(consorcio_id: int, recargo_id: int, data: PagoCuentaRequest, db: Session = Depends(get_db),
                  usuario: Usuario = Depends(get_current_user)):
    return CobranzasService(db).pagar(consorcio_id, usuario.id, recargo_id, data, es_recargo=True)


@router.post("/{consorcio_id}/cuentas-corrientes/recargos/{recargo_id}/anular")
def anular_recargo(consorcio_id: int, recargo_id: int, data: AnulacionRequest, db: Session = Depends(get_db),
                   usuario: Usuario = Depends(get_current_user)):
    return CobranzasService(db).anular(consorcio_id, usuario.id, recargo_id, data)


@router.get("/{consorcio_id}/cuentas-corrientes/{unidad_id}/pdf")
def descargar_estado_cuenta(consorcio_id: int, unidad_id: int, db: Session = Depends(get_db),
                             usuario: Usuario = Depends(get_current_user)):
    from models.consorcio import Consorcio
    from services.cuenta_corriente_pdf import render_cuenta
    from services.cobranzas_service import hoy_local
    detalle = CuentaCorrienteService(db).detalle(consorcio_id, unidad_id, usuario.id)
    contenido = render_cuenta(detalle, db.get(Consorcio, consorcio_id).nombre, hoy_local())
    return Response(contenido, media_type="application/pdf", headers={
        "Content-Disposition": f'attachment; filename="cuenta-unidad-{unidad_id}.pdf"',
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    })
