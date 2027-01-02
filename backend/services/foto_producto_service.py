from hashlib import sha256
from io import BytesIO

from fastapi import HTTPException
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.comercio import Comercio
from models.foto_producto import FotoProducto
from models.producto import Producto
from repositories.comercio_repository import ComercioRepository
from services.auditoria_admin_service import registrar_accion_admin

MAX_BYTES = 5 * 1024 * 1024


def optimizar_foto(data: bytes) -> bytes:
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "La imagen supera los 5 MB.")
    try:
        with Image.open(BytesIO(data), formats=("JPEG", "PNG", "WEBP")) as original:
            if (original.format not in {"JPEG", "PNG", "WEBP"} or original.width * original.height > 16_000_000
                    or getattr(original, "n_frames", 1) != 1):
                raise ValueError("Formato o dimensiones inválidos")
            imagen = ImageOps.exif_transpose(original).convert("RGBA")
            imagen.thumbnail((720, 720), Image.Resampling.LANCZOS)
            fondo = Image.new("RGB", imagen.size, "#ffffff")
            fondo.paste(imagen, mask=imagen.getchannel("A"))
            salida = BytesIO()
            fondo.save(salida, "WEBP", quality=82, method=4)
            return salida.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise HTTPException(422, "Seleccioná una foto JPG, PNG o WebP válida, no animada y de hasta 16 megapíxeles.") from None


class FotoProductoService:
    def __init__(self, db: Session):
        self.db = db

    def _producto(self, comercio_id: int, producto_id: int, usuario_id: int):
        if not ComercioRepository(self.db).es_propietario(comercio_id, usuario_id):
            raise HTTPException(403, "No podés modificar las fotos de este comercio")
        producto = self.db.scalar(select(Producto).where(
            Producto.id == producto_id, Producto.comercio_id == comercio_id
        ).with_for_update().execution_options(populate_existing=True))
        if producto is None:
            raise HTTPException(404, "Producto no encontrado en este comercio")
        return producto

    def guardar(self, comercio_id: int, producto_id: int, usuario_id: int, data: bytes):
        # Autorización previa a la decodificación de contenido no confiable.
        if not ComercioRepository(self.db).es_propietario(comercio_id, usuario_id):
            raise HTTPException(403, "No podés modificar las fotos de este comercio")
        optimizada = optimizar_foto(data)
        try:
            producto = self._producto(comercio_id, producto_id, usuario_id)
            comercio = self.db.get(Comercio, comercio_id)
            if producto.estado != "ACTIVO" or comercio is None or comercio.estado != "ACTIVO":
                raise HTTPException(409, "El producto y el comercio deben estar activos")
            foto = self.db.get(FotoProducto, producto_id)
            if foto is None:
                foto = FotoProducto(producto_id=producto_id, contenido=optimizada)
                self.db.add(foto)
            else:
                foto.contenido = optimizada
            version = sha256(optimizada).hexdigest()
            if producto.foto_version != version:
                registrar_accion_admin(self.db, usuario_id, "PRODUCTO_FOTO_MODIFICADA", producto_id)
            producto.foto_version = version
            self.db.commit()
            self.db.refresh(producto)
            return producto
        except Exception:
            self.db.rollback()
            raise

    def eliminar(self, comercio_id: int, producto_id: int, usuario_id: int):
        try:
            producto = self._producto(comercio_id, producto_id, usuario_id)
            foto = self.db.get(FotoProducto, producto_id)
            if foto is not None:
                self.db.delete(foto)
            if foto is not None or producto.foto_version is not None:
                registrar_accion_admin(self.db, usuario_id, "PRODUCTO_FOTO_ELIMINADA", producto_id)
            producto.foto_version = None
            self.db.commit()
            self.db.refresh(producto)
            return producto
        except Exception:
            self.db.rollback()
            raise

    def obtener(self, comercio_id: int, producto_id: int):
        fila = self.db.execute(select(FotoProducto.contenido, Producto.foto_version)
            .join(Producto, Producto.id == FotoProducto.producto_id)
            .join(Comercio, Comercio.id == Producto.comercio_id)
            .where(Producto.id == producto_id, Producto.comercio_id == comercio_id,
                   Producto.estado == "ACTIVO", Comercio.estado == "ACTIVO",
                   Producto.foto_version.is_not(None))).first()
        if fila is None:
            raise HTTPException(404, "Foto no disponible")
        return fila
