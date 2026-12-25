from fastapi import HTTPException
from sqlalchemy import and_, func, or_, select
from models.producto_favorito import ProductoFavorito
from models.usuario import Usuario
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
               zona_id: int | None = None, consorcio_id: int | None = None, categoria: str | None = None, favoritos: bool = False):
        if consorcio_id is not None:
            ComercioComunitarioService(self.db)._acceso(consorcio_id, usuario_id)
            zona = self.db.get(ZonaComercialConsorcio, consorcio_id)
            if zona is None:
                return CatalogoClienteResponse(productos=[], pagina=pagina, hay_mas=False)
            zona_id = zona.zona_id
        favorito = select(ProductoFavorito.producto_id).where(
            ProductoFavorito.usuario_id == usuario_id, ProductoFavorito.producto_id == Producto.id
        ).exists()
        disponible = and_(Producto.stock > 0, Comercio.disponibilidad_pedidos == "RECIBIENDO_PEDIDOS")
        q = (select(Producto.id, Producto.nombre, Producto.precio, Comercio.id,
                    Comercio.nombre, Comercio.categoria, Zona.nombre, Producto.categoria_producto,
                    Producto.presentacion, Producto.descripcion, Producto.foto_version, Comercio.foto_perfil_version, favorito, disponible)
             .join(Comercio, Comercio.id == Producto.comercio_id)
             .join(Zona, Zona.id == Comercio.zona_id)
             .where(Producto.estado == "ACTIVO", Comercio.estado == "ACTIVO", Zona.estado == "ACTIVA"))
        q = q.where(favorito if favoritos else disponible)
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
                                         presentacion=pres, descripcion=desc, foto_version=foto, comercio_foto_version=cfoto, favorito=fav, disponible=disp)
                       for p, n, v, c, cn, cat, z, cp, pres, desc, foto, cfoto, fav, disp in filas[:24]])

    def cambiar_favorito(self, usuario_id: int, producto_id: int, guardar: bool):
        # Serializar cambios del mismo usuario: evita duplicados y carreras de cuota.
        try:
            self.db.scalar(select(Usuario.id).where(Usuario.id == usuario_id).with_for_update())
            existente = self.db.get(ProductoFavorito, (usuario_id, producto_id))
            if guardar and existente is None:
                visible = self.db.scalar(select(Producto.id).join(Comercio).join(Zona, Zona.id == Comercio.zona_id).where(
                    Producto.id == producto_id, Producto.estado == "ACTIVO", Comercio.estado == "ACTIVO", Zona.estado == "ACTIVA"))
                if visible is None:
                    raise HTTPException(404, "Producto no disponible")
                cantidad = self.db.scalar(select(func.count()).select_from(ProductoFavorito).where(ProductoFavorito.usuario_id == usuario_id))
                if cantidad >= 200:
                    raise HTTPException(409, "Llegaste al límite de 200 favoritos. Quitá alguno antes de guardar otro.")
                self.db.add(ProductoFavorito(usuario_id=usuario_id, producto_id=producto_id))
            elif not guardar and existente is not None:
                self.db.delete(existente)
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        return {"favorito": guardar}

    def limpiar_favoritos_inactivos(self, usuario_id: int):
        from sqlalchemy import delete
        try:
            self.db.scalar(select(Usuario.id).where(Usuario.id == usuario_id).with_for_update())
            visibles = select(Producto.id).join(Comercio).join(Zona, Zona.id == Comercio.zona_id).where(
                Producto.estado == "ACTIVO", Comercio.estado == "ACTIVO", Zona.estado == "ACTIVA")
            resultado = self.db.execute(delete(ProductoFavorito).where(
                ProductoFavorito.usuario_id == usuario_id, ProductoFavorito.producto_id.not_in(visibles)))
            self.db.commit()
            return {"eliminados": resultado.rowcount}
        except Exception:
            self.db.rollback()
            raise
