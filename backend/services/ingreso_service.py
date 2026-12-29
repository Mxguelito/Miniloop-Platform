
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.ingreso import Ingreso
from models.usuario import Usuario

from repositories.consorcio_repository import ConsorcioRepository
from repositories.ingreso_repository import IngresoRepository

from schemas.ingreso import (
    IngresoCreate,
    IngresoResponse,
    IngresoAgrupadoResponse,
    IngresosListadoResponse,
)

from services.suscripcion_service import SuscripcionService
from services.auditoria_admin_service import registrar_accion_consorcio


class IngresoService:

    def __init__(self, db: Session):
        self.db = db

        self.ingreso_repository = IngresoRepository(db)
        self.consorcio_repository = ConsorcioRepository(db)
        self.suscripcion_service = SuscripcionService(db)

    # =========================
    # REGISTRAR INGRESO
    # =========================

    def crear(
        self,
        consorcio_id: int,
        data: IngresoCreate,
        usuario: Usuario
    ) -> Ingreso:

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
                    "ingresos en este consorcio"
                )
            )

        # Validar suscripcion comercial
        self.suscripcion_service.validar_acceso(
            consorcio_id
        )

        try:
            ingreso = self.ingreso_repository.crear(
                consorcio_id=consorcio_id,
                concepto=data.concepto.strip(),
                monto=data.monto,
                fecha=data.fecha,
                tipo="MANUAL",
                commit=False
            )
            registrar_accion_consorcio(
                self.db, usuario.id, "INGRESO_MANUAL_REGISTRADO", ingreso.id, consorcio_id
            )
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise

        self.db.refresh(ingreso)
        return ingreso

    # =========================
    # LISTAR INGRESOS
    # =========================

    def listar(
        self,
        consorcio_id: int,
        usuario: Usuario
    ) -> IngresosListadoResponse:

        # 1. Verificar pertenencia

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

        # 2. Validar suscripcion comercial

        self.suscripcion_service.validar_acceso(
            consorcio_id
        )

        # 3. Verificar rol

        es_administrador = (
            self.consorcio_repository.es_administrador(
                consorcio_id,
                usuario.id
            )
        )

        # 4. Obtener ingresos

        ingresos = (
            self.ingreso_repository
            .listar_por_consorcio(consorcio_id)
        )

        total = sum(
            (ingreso.monto for ingreso in ingresos),
            Decimal("0.00")
        )

        # 5. Vista detallada del administrador

        if es_administrador:

            return IngresosListadoResponse(
                vista="DETALLADA",
                total=total,
                movimientos=[
                    IngresoResponse.model_validate(ingreso)
                    for ingreso in ingresos
                ]
            )

        # 6. Vista agrupada del vecino

        total_expensas = sum(
            (
                ingreso.monto
                for ingreso in ingresos
                if ingreso.tipo == "EXPENSA"
            ),
            Decimal("0.00")
        )

        total_otros_ingresos = total - total_expensas

        resumen: list[IngresoAgrupadoResponse] = []

        if total_expensas > 0:

            resumen.append(
                IngresoAgrupadoResponse(
                    tipo="EXPENSA",
                    concepto="Recaudación de expensas",
                    monto=total_expensas
                )
            )

        if total_otros_ingresos > 0:

            resumen.append(
                IngresoAgrupadoResponse(
                    tipo="MANUAL",
                    concepto="Otros ingresos",
                    monto=total_otros_ingresos
                )
            )

        return IngresosListadoResponse(
            vista="AGRUPADA",
            total=total,
            resumen=resumen
        )
