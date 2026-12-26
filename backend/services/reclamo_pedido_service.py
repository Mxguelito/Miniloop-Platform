"""Order support: participants can see only their own cases; operators can resolve."""
from datetime import UTC, datetime
from fastapi import HTTPException
from sqlalchemy import select, func
from models.reclamo_pedido import ReclamoPedido as R
from models.pedido import Pedido as P
from models.comercio import Comercio
from models.usuario import Usuario
from models.usuario_comercio import UsuarioComercio as M
from models.notificacion import Notificacion as N
from services.auditoria_admin_service import registrar_accion_admin

MOTIVOS = {
    "CLIENTE": {"PEDIDO_INCORRECTO", "PEDIDO_INCOMPLETO", "PRODUCTO_DANADO", "PEDIDO_NO_RECIBIDO", "PROBLEMA_CON_PAGO", "OTRO"},
    "COMERCIO": {"PROBLEMA_CON_PEDIDO", "PROBLEMA_CON_CLIENTE", "PROBLEMA_CON_DELIVERY", "PROBLEMA_CON_PAGO", "OTRO"},
}


def autorizado(db, pedido, usuario_id, rol):
    if rol == "CLIENTE":
        return pedido.usuario_id == usuario_id
    return rol == "COMERCIO" and bool(db.scalar(select(M.usuario_id).where(
        M.usuario_id == usuario_id, M.comercio_id == pedido.comercio_id, M.rol == "PROPIETARIO")))


def pedido_autorizado(db, pedido_id, usuario_id, rol, bloquear=False):
    q = select(P).where(P.id == pedido_id)
    if bloquear:
        q = q.with_for_update().execution_options(populate_existing=True)
    p = db.scalar(q)
    if not p or not autorizado(db, p, usuario_id, rol):
        raise HTTPException(404, "Pedido no encontrado")
    return p


def vista(r, admin=False):
    data = {k:getattr(r,k) for k in ("id","pedido_id","rol_reportante","motivo","descripcion","estado",
        "creado_en","revisado_en","resuelto_en","respuesta")}
    if admin:
        data.update(reportante_id=r.reportante_id, revisado_por_id=r.revisado_por_id, resuelto_por_id=r.resuelto_por_id)
    return data


def lista_propia(db, pedido_id, usuario_id, rol, pagina, limite):
    pedido_autorizado(db,pedido_id,usuario_id,rol)
    q = select(R).where(R.pedido_id == pedido_id, R.reportante_id == usuario_id, R.rol_reportante == rol)
    return {"total":db.scalar(select(func.count()).select_from(q.subquery())),
            "activo":bool(db.scalar(q.where(R.estado != "RESUELTA").limit(1))),
            "items":[vista(r) for r in db.scalars(q.order_by(R.id.desc()).offset((pagina-1)*limite).limit(limite))]}


def aviso_admin(db,r):
    for uid in db.scalars(select(Usuario.id).where(Usuario.estado == "ACTIVO", Usuario.rol_global == "SUPER_ADMIN")):
        db.add(N(usuario_id=uid, area="pedidos", alcance="plataforma_admin", recurso_id=r.id,
                 titulo=f"Reclamo #{r.id}", detalle="Nuevo caso de atención", ruta=f"/admin/soporte?pedido={r.pedido_id}"))


def crear(db,pedido_id,usuario_id,rol,motivo,descripcion):
    try:
        if motivo not in MOTIVOS.get(rol,set()):
            raise HTTPException(400,"Seleccioná un motivo válido")
        descripcion=descripcion.strip()
        if not descripcion or len(descripcion)>1500:
            raise HTTPException(400,"Describí el problema en hasta 1500 caracteres")
        pedido_autorizado(db,pedido_id,usuario_id,rol,bloquear=True)
        previo=db.scalar(select(R).where(R.pedido_id==pedido_id,R.reportante_id==usuario_id,
            R.rol_reportante==rol,R.estado!="RESUELTA"))
        if previo:
            if previo.motivo==motivo and previo.descripcion==descripcion:
                resultado = vista(previo)
                db.commit()
                return resultado
            raise HTTPException(409,"Ya tenés un reclamo en curso para este pedido")
        r=R(pedido_id=pedido_id,reportante_id=usuario_id,rol_reportante=rol,motivo=motivo,descripcion=descripcion)
        db.add(r);db.flush()
        aviso_admin(db,r)
        db.commit();db.refresh(r)
        return vista(r)
    except Exception:
        db.rollback()
        raise


def lista_admin(db,estado,pagina,limite,pedido_id=None):
    q=select(R,P.estado,Comercio.nombre).join(P,P.id==R.pedido_id).join(Comercio,Comercio.id==P.comercio_id)
    if estado=="PENDIENTES":
        q=q.where(R.estado!="RESUELTA")
    elif estado!="TODAS":
        q=q.where(R.estado==estado)
    if pedido_id is not None:
        q=q.where(R.pedido_id==pedido_id)
    counts=dict(db.execute(select(R.estado,func.count(R.id)).group_by(R.estado)).all())
    return {"total":db.scalar(select(func.count()).select_from(q.subquery())), "conteos":counts,
        "items":[dict(vista(r,True),estado_pedido=e,comercio=c) for r,e,c in
                 db.execute(q.order_by(R.estado=="RESUELTA",R.id.desc()).offset((pagina-1)*limite).limit(limite))]}


def actualizar(db,reclamo_id,admin_id,accion,respuesta):
    try:
        r=db.scalar(select(R).where(R.id==reclamo_id).with_for_update().execution_options(populate_existing=True))
        if not r:
            raise HTTPException(404,"Reclamo no encontrado")
        ahora=datetime.now(UTC)
        if accion=="REVISAR" and r.estado=="ABIERTA":
            r.estado="EN_REVISION";r.revisado_en=ahora;r.revisado_por_id=admin_id
        elif accion=="RESOLVER" and r.estado in ("ABIERTA","EN_REVISION"):
            respuesta=(respuesta or "").strip()
            if not respuesta or len(respuesta)>1500:
                raise HTTPException(400,"Escribí una respuesta para quien reportó el problema")
            r.estado="RESUELTA";r.respuesta=respuesta;r.resuelto_en=ahora;r.resuelto_por_id=admin_id
        else:
            raise HTTPException(409,"El reclamo cambió de estado; actualizá la bandeja")
        p=db.get(P,r.pedido_id)
        # Only notify the original author, and only while still entitled.
        if p and autorizado(db,p,r.reportante_id,r.rol_reportante) and db.scalar(select(Usuario.id).where(
            Usuario.id==r.reportante_id,Usuario.estado=="ACTIVO")):
            cliente=r.rol_reportante=="CLIENTE"
            db.add(N(usuario_id=r.reportante_id,area="pedidos" if cliente else "comercio",
                alcance="usuario" if cliente else "comercio",recurso_id=r.reportante_id if cliente else p.comercio_id,
                titulo=f"Reclamo #{r.id}",detalle="En revisión" if r.estado=="EN_REVISION" else "Respuesta disponible",
                ruta=f"/mis-pedidos/{p.id}?ayuda=1" if cliente else f"/mis-comercios/{p.comercio_id}/pedidos/{p.id}?ayuda=1"))
        registrar_accion_admin(db, admin_id, "SOPORTE_" + accion, r.id)
        db.commit();db.refresh(r)
        return vista(r,True)
    except Exception:
        db.rollback()
        raise
