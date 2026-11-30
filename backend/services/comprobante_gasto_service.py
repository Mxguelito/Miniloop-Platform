from pathlib import PurePosixPath

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models.gasto import Gasto
from models.usuario import Usuario
from models.comprobante_gasto import ComprobanteGasto

from repositories.consorcio_repository import (
    ConsorcioRepository
)
from repositories.comprobante_gasto_repository import (
    ComprobanteGastoRepository
)


class ComprobanteGastoService:

    MAXIMO_BYTES = 5 * 1024 * 1024

    TIPOS_PERMITIDOS = {
        "application/pdf": {".pdf"},
        "image/jpeg": {".jpg", ".jpeg"},
        "image/png": {".png"}
    }

    def __init__(self, db: Session):

        self.db = db

        self.consorcio_repository = (
            ConsorcioRepository(db)
        )

        self.comprobante_repository = (
            ComprobanteGastoRepository(db)
        )

    # =========================
    # VALIDAR GASTO
    # =========================

    def _validar_gasto(
        self,
        consorcio_id: int,
        gasto_id: int
    ) -> Gasto:

        gasto = (
            self.db.query(Gasto)
            .filter(
                Gasto.id == gasto_id,
                Gasto.consorcio_id == consorcio_id
            )
            .first()
        )

        if gasto is None:

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Gasto no encontrado"
            )

        return gasto

    # =========================
    # VALIDAR ARCHIVO
    # =========================

    def _validar_archivo(
        self,
        nombre_archivo: str,
        tipo_contenido: str,
        contenido: bytes
    ) -> str:

        nombre_archivo = PurePosixPath(
            nombre_archivo.replace("\\", "/")
        ).name.strip()

        if (
            not nombre_archivo
            or len(nombre_archivo) > 255
            or any(
                ord(c) < 32 or ord(c) == 127
                for c in nombre_archivo
            )
        ):

            raise HTTPException(
                status_code=400,
                detail="Nombre de archivo inválido"
            )

        if not contenido:

            raise HTTPException(
                status_code=400,
                detail="El archivo está vacío"
            )

        if len(contenido) > self.MAXIMO_BYTES:

            raise HTTPException(
                status_code=413,
                detail="El archivo supera los 5 MB"
            )

        extension = PurePosixPath(
            nombre_archivo
        ).suffix.lower()

        extensiones = self.TIPOS_PERMITIDOS.get(
            tipo_contenido,
            set()
        )

        if extension not in extensiones:

            raise HTTPException(
                status_code=415,
                detail="Solo se permiten PDF, JPG y PNG"
            )

        firmas = {
            "application/pdf": b"%PDF-",
            "image/jpeg": b"\xff\xd8\xff",
            "image/png": b"\x89PNG\r\n\x1a\n"
        }

        if not contenido.startswith(
            firmas[tipo_contenido]
        ):

            raise HTTPException(
                status_code=415,
                detail=(
                    "El contenido del archivo no coincide "
                    "con su formato"
                )
            )

        return nombre_archivo

    # =========================
    # ADJUNTAR COMPROBANTE
    # =========================

    def adjuntar(
        self,
        consorcio_id: int,
        gasto_id: int,
        usuario: Usuario,
        nombre_archivo: str,
        tipo_contenido: str,
        contenido: bytes
    ) -> ComprobanteGasto:

        es_administrador = (
            self.consorcio_repository.es_administrador(
                consorcio_id,
                usuario.id
            )
        )

        if not es_administrador:

            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    "No tenés permisos para adjuntar "
                    "comprobantes"
                )
            )

        self._validar_gasto(
            consorcio_id,
            gasto_id
        )

        nombre_archivo = self._validar_archivo(
            nombre_archivo,
            tipo_contenido,
            contenido
        )

        if self.comprobante_repository.existe(gasto_id):

            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="El gasto ya tiene un comprobante"
            )

        try:

            comprobante = (
                self.comprobante_repository.crear(
                    gasto_id=gasto_id,
                    nombre_archivo=nombre_archivo,
                    tipo_contenido=tipo_contenido,
                    contenido=contenido
                )
            )

            self.db.commit()

        except IntegrityError as error:

            self.db.rollback()

            if self.comprobante_repository.existe(gasto_id):

                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="El gasto ya tiene un comprobante"
                ) from error

            raise

        except Exception:

            self.db.rollback()
            raise

        self.db.refresh(comprobante)

        return comprobante

    # =========================
    # OBTENER COMPROBANTE
    # =========================

    def obtener(
        self,
        consorcio_id: int,
        gasto_id: int,
        usuario: Usuario
    ) -> ComprobanteGasto:

        es_miembro = (
            self.consorcio_repository.es_miembro(
                consorcio_id,
                usuario.id
            )
        )

        if not es_miembro:

            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No pertenecés a este consorcio"
            )

        self._validar_gasto(
            consorcio_id,
            gasto_id
        )

        comprobante = (
            self.comprobante_repository.obtener_por_gasto(
                gasto_id
            )
        )

        if comprobante is None:

            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="El gasto no tiene comprobante"
            )

        return comprobante