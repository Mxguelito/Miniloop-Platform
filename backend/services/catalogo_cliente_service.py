from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from models.comercio import Comercio
from models.producto import Producto
from models.zona import Zona
from models.zona_comercial_consorcio import ZonaComercialConsorcio
from schemas.catalogo_cliente import CatalogoClienteResponse, ProductoCatalogo
from services.comercio_comunitario_service import ComercioComunitarioService


class CatalogoClienteService:
    def __init__(self, db: Session):
        self.db = db

    def buscar(self, usuario_id: int, texto: str, orden: str, pagina: int,
               zona_id: int | None = None, consorcio_id: int | None = None, categoria: str | None = None):
        if consorcio_id is not None:
            ComercioComunitarioService(self.db)._acceso(consorcio_id, usuario_id)
            zona = self.db.get(ZonaComercialConsorcio, consorcio_id)
            if zona is None:
                return CatalogoClienteResponse(productos=[], pagina=pagina, hay_mas=False)
            zona_id = zona.zona_id
        q = (select(Producto.id, Producto.nombre, Producto.precio, Comercio.id,
                    Comercio.nombre, Comercio.categoria, Zona.nombre, Producto.categoria_producto,
                    Producto.presentacion, Producto.descripcion, Producto.foto_version)
             .join(Comercio, Comercio.id == Producto.comercio_id)
             .join(Zona, Zona.id == Comercio.zona_id)
             .where(Producto.estado == "ACTIVO", Producto.stock > 0,
                    Comercio.estado == "ACTIVO",
                    Comercio.disponibilidad_pedidos == "RECIBIENDO_PEDIDOS",
                    Zona.estado == "ACTIVA"))
        if zona_id is not None:
            q = q.where(Zona.id == zona_id)
        categorias = self.db.scalars(q.with_only_columns(Producto.categoria_producto)
            .where(Producto.categoria_producto.is_not(None)).distinct()
            .order_by(Producto.categoria_producto).limit(100)).all()
        if categoria:
            q = q.where(func.lower(Producto.categoria_producto) == categoria.strip().lower())
        for termino in texto.strip().lower().split()[:8]:
            q = q.where(or_(func.lower(Producto.nombre).contains(termino, autoescape=True),
                            func.lower(Producto.categoria_producto).contains(termino, autoescape=True),
                            func.lower(Producto.presentacion).contains(termino, autoescape=True),
                            func.lower(Producto.descripcion).contains(termino, autoescape=True),
                            func.lower(Comercio.nombre).contains(termino, autoescape=True),
                            func.lower(Comercio.categoria).contains(termino, autoescape=True),
                            func.lower(Zona.nombre).contains(termino, autoescape=True)))
        criterios = {"precio_asc": Producto.precio.asc(), "precio_desc": Producto.precio.desc(),
                     "nombre": func.lower(Producto.nombre)}
        filas = self.db.execute(q.order_by(criterios[orden], Producto.id)
                               .offset((pagina - 1) * 24).limit(25)).all()
        return CatalogoClienteResponse(
            pagina=pagina, hay_mas=len(filas) > 24, categorias=categorias,
            productos=[ProductoCatalogo(producto_id=p, nombre=n, precio=v, comercio_id=c,
                                         comercio=cn, categoria=cat, zona=z, categoria_producto=cp,
                                         presentacion=pres, descripcion=desc, foto_version=foto)
                       for p, n, v, c, cn, cat, z, cp, pres, desc, foto in filas[:24]])
