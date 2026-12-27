"""Complete individual offer workflow in the isolated contractual rehearsal."""
from services.auditoria_admin_service import registrar_accion_consorcio
from datetime import UTC, datetime, timedelta
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from controllers.contrato_piloto_controller import piloto_habilitado, verificar_admin
from core.contrato_piloto import huella
from database import get_db
from dependencies.auth_dependency import get_current_super_admin, get_current_user
from models.consorcio import Consorcio
from models.oferta_consorcio import OfertaConsorcio
from models.usuario import Usuario
from models.usuario_consorcio import UsuarioConsorcio
from schemas.oferta_consorcio import CrearOferta, ResolverOferta

admin_router = APIRouter(prefix="/admin/contratos", tags=["Ofertas individuales"],
                         dependencies=[Depends(piloto_habilitado), Depends(get_current_super_admin)])
cliente_router = APIRouter(prefix="/consorcios/{consorcio_id}/contratos", tags=["Mis contratos"],
                           dependencies=[Depends(piloto_habilitado)])

DOMINIOS = ("example.com", "example.net", "example.org")


def ficticio(usuario):
    return usuario.email.rsplit("@", 1)[-1].lower() in DOMINIOS


def destinatario_valido(db, consorcio_id, usuario_id):
    usuario = db.scalar(select(Usuario).join(UsuarioConsorcio, UsuarioConsorcio.usuario_id == Usuario.id).where(
        Usuario.id == usuario_id, Usuario.estado == "ACTIVO",
        UsuarioConsorcio.consorcio_id == consorcio_id, UsuarioConsorcio.rol == "ADMINISTRADOR"))
    if usuario is None or not ficticio(usuario):
        raise HTTPException(422, "Seleccioná un administrador ficticio activo de ese consorcio")
    return usuario


def documento(referencia, consorcio_id, destinatario_id, emisor_id, monto, vence):
    return (
        "MINILOOP CONSORCIOS — PROPUESTA INDIVIDUAL DE DEMOSTRACIÓN\n"
        "Documento ficticio, no vinculante. No habilita pagos, servicios ni cargos.\n\n"
        f"Referencia: {referencia}\nConsorcio técnico: {consorcio_id}\n"
        f"Destinatario técnico: {destinatario_id}\nEmisor técnico: {emisor_id}\n"
        f"Precio mensual simulado: ARS {monto}.00 por consorcio\n"
        f"Disponible para responder hasta: {vence.isoformat()} (UTC)\n\n"
        "Alcance simulado: expensas, ingresos, gastos, liquidaciones, documentos y portal comunitario. "
        "No incluye Mercado, Delivery ni custodia de fondos de expensas.\n\n"
        "El ejercicio verifica el envío individual, la lectura del texto exacto, la aceptación o rechazo, "
        "y la conservación de la evidencia. No verifica representación legal ni equivale a firma digital. "
        "La contratación efectiva requiere aprobar el contrato y anexos definitivos, privacidad, "
        "identificación fiscal, representación y condiciones comerciales."
    )


def serializar(f):
    return {k: getattr(f, k) for k in (
        "id", "referencia", "consorcio_id", "destinatario_id", "emisor_id", "monto_ars",
        "texto", "sha256", "estado", "creado_en", "vence_en", "resuelto_en", "resuelto_por"
    )} | {"simulacion": True, "vencida": f.estado == "ENVIADA" and f.vence_en <= datetime.now(UTC)}


def pagina(db, q, antes):
    if antes is not None:
        q = q.where(OfertaConsorcio.id < antes)
    filas = list(db.scalars(q.order_by(OfertaConsorcio.id.desc()).limit(26)))
    return {"items": [serializar(f) for f in filas[:25]], "siguiente": filas[24].id if len(filas) > 25 else None}


def privada(response):
    response.headers["Cache-Control"] = "private, no-store"


@admin_router.get("/destinatarios")
def destinatarios(response: Response, consorcio_id: int | None = Query(None, gt=0), db: Session = Depends(get_db)):
    privada(response)
    q = select(Consorcio.id.label("consorcio_id"), Consorcio.nombre.label("consorcio"),
               Usuario.id.label("usuario_id"), Usuario.nombre.label("usuario")).join(
        UsuarioConsorcio, UsuarioConsorcio.consorcio_id == Consorcio.id).join(
        Usuario, Usuario.id == UsuarioConsorcio.usuario_id).where(
        UsuarioConsorcio.rol == "ADMINISTRADOR", Usuario.estado == "ACTIVO",
        or_(*(func.lower(Usuario.email).endswith("@" + d) for d in DOMINIOS)))
    if consorcio_id is not None:
        q = q.where(Consorcio.id == consorcio_id)
    filas = db.execute(q.distinct().order_by(Consorcio.id.desc(), Usuario.id).limit(101)).mappings().all()
    return {"items": [dict(f) for f in filas[:100]], "limitado": len(filas) > 100}


@admin_router.get("")
def listar_admin(response: Response, antes: int | None = Query(None, gt=0), db: Session = Depends(get_db)):
    privada(response)
    return pagina(db, select(OfertaConsorcio), antes)


@admin_router.post("", status_code=201)
def enviar(datos: CrearOferta, response: Response, db: Session = Depends(get_db),
           usuario: Usuario = Depends(get_current_super_admin)):
    privada(response)
    destinatario_valido(db, datos.consorcio_id, datos.destinatario_id)
    referencia = str(uuid4())
    vence = datetime.now(UTC) + timedelta(days=30)
    texto = documento(referencia, datos.consorcio_id, datos.destinatario_id, usuario.id, datos.monto_ars, vence)
    fila = OfertaConsorcio(referencia=referencia, consorcio_id=datos.consorcio_id, destinatario_id=datos.destinatario_id,
                           emisor_id=usuario.id, monto_ars=datos.monto_ars, texto=texto, sha256=huella(texto),
                           estado="ENVIADA", vence_en=vence)
    db.add(fila)
    try:
        db.flush()
        registrar_accion_consorcio(db, usuario.id, "PROPUESTA_PILOTO_ENVIADA", fila.id, datos.consorcio_id)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Ya existe una propuesta pendiente o los datos cambiaron. Actualizá la lista.")
    db.refresh(fila)
    return serializar(fila)


def resolver(db, fila, accion, actor_id):
    if fila.estado == accion and fila.resuelto_por == actor_id:
        return serializar(fila)
    if fila.estado != "ENVIADA":
        raise HTTPException(409, "La propuesta ya fue resuelta")
    if accion != "RETIRADA" and fila.vence_en <= datetime.now(UTC):
        raise HTTPException(409, "La propuesta venció")
    fila.estado, fila.resuelto_por, fila.resuelto_en = accion, actor_id, datetime.now(UTC)
    try:
        registrar_accion_consorcio(db, actor_id, "PROPUESTA_PILOTO_" + accion, fila.id, fila.consorcio_id)
        db.commit()
    except Exception:
        db.rollback()
        raise
    db.refresh(fila)
    return serializar(fila)


@admin_router.post("/{oferta_id}/retirar")
def retirar(oferta_id: int, response: Response, db: Session = Depends(get_db),
            usuario: Usuario = Depends(get_current_super_admin)):
    privada(response)
    fila = db.scalar(select(OfertaConsorcio).where(OfertaConsorcio.id == oferta_id).with_for_update())
    if fila is None:
        raise HTTPException(404, "Propuesta no encontrada")
    return resolver(db, fila, "RETIRADA", usuario.id)


def verificar_cliente(consorcio_id, db, usuario):
    verificar_admin(consorcio_id, db, usuario)
    if not ficticio(usuario):
        raise HTTPException(403, "Usá una cuenta ficticia para esta prueba")


def consulta_cliente(consorcio_id, usuario):
    return select(OfertaConsorcio).where(OfertaConsorcio.consorcio_id == consorcio_id,
                                        OfertaConsorcio.destinatario_id == usuario.id)


@cliente_router.get("")
def listar_cliente(consorcio_id: int, response: Response, antes: int | None = Query(None, gt=0),
                   db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    privada(response)
    verificar_cliente(consorcio_id, db, usuario)
    return pagina(db, consulta_cliente(consorcio_id, usuario), antes)


@cliente_router.post("/{oferta_id}/resolver")
def responder(consorcio_id: int, oferta_id: int, datos: ResolverOferta, response: Response,
              db: Session = Depends(get_db), usuario: Usuario = Depends(get_current_user)):
    privada(response)
    verificar_cliente(consorcio_id, db, usuario)
    fila = db.scalar(consulta_cliente(consorcio_id, usuario).where(OfertaConsorcio.id == oferta_id).with_for_update())
    if fila is None:
        raise HTTPException(404, "Propuesta no encontrada")
    if datos.sha256 != fila.sha256 or huella(fila.texto) != fila.sha256:
        raise HTTPException(409, "El documento no coincide; volvé a consultarlo")
    return resolver(db, fila, datos.accion, usuario.id)

