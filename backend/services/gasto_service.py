
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.gasto import Gasto
from models.usuario import Usuario

from repositories.consorcio_repository import ConsorcioRepository
from repositories.gasto_repository import GastoRepository
from repositories.comprobante_gasto_repository import ComprobanteGastoRepository

from schemas.gasto import GastoCreate, GastoResponse
from services.suscripcion_service import SuscripcionService
from services.auditoria_admin_service import registrar_accion_consorcio


class GastoService:

    def __init__(self, db: Session):
        self.db = db

        self.gasto_repository = GastoRepository(db)
        self.consorcio_repository = ConsorcioRepository(db)
        self.comprobante_repository = ComprobanteGastoRepository(db)
        self.suscripcion_service = SuscripcionService(db)

    # =========================
    # REGISTRAR GASTO
    # =========================

    def crear(
        self,
        consorcio_id: int,
        data: GastoCreate,
        usuario: Usuario
    ) -> Gasto:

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
                    "No tenés permisos para registrar "
                    "gastos en este consorcio"
                )
            )

        # Validar suscripcion comercial
        self.suscripcion_service.validar_acceso(
            consorcio_id
        )

        try:
            gasto = self.gasto_repository.crear(
                consorcio_id=consorcio_id,
                concepto=data.concepto.strip(),
                monto=data.monto,
                fecha=data.fecha,
                commit=False
            )
            registrar_accion_consorcio(
                self.db, usuario.id, "GASTO_REGISTRADO", gasto.id, consorcio_id
            )
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise

        self.db.refresh(gasto)
        return gasto

    # =========================
    # LISTAR GASTOS
    # =========================

    def listar(
        self,
        consorcio_id: int,
        usuario: Usuario
    ) -> list[GastoResponse]:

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

        # Validar suscripcion comercial
        self.suscripcion_service.validar_acceso(
            consorcio_id
        )

        gastos = (
            self.gasto_repository.listar_por_consorcio(
                consorcio_id
            )
        )

        gastos_con_comprobante = (
            self.comprobante_repository
            .listar_gastos_con_comprobante(
                consorcio_id
            )
        )

        return [
            GastoResponse(
                id=gasto.id,
                consorcio_id=gasto.consorcio_id,
                concepto=gasto.concepto,
                monto=gasto.monto,
                fecha=gasto.fecha,
                tiene_comprobante=(
                    gasto.id in gastos_con_comprobante
                )
            )
            for gasto in gastos
        ]
