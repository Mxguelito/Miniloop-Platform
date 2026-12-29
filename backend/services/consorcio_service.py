from sqlalchemy import select
from sqlalchemy.orm import Session

from models.consorcio import Consorcio
from models.usuario import Usuario
from models.zona import Zona
from models.zona_comercial_consorcio import ZonaComercialConsorcio
from repositories.consorcio_repository import ConsorcioRepository
from repositories.unidad_repository import UnidadRepository
from schemas.consorcio import ConsorcioCreate
from fastapi import HTTPException, status

from services.plan_service import PlanService
from services.auditoria_admin_service import registrar_accion_consorcio
from services.suscripcion_service import SuscripcionService
from repositories.suscripcion_repository import SuscripcionRepository

class ConsorcioService:

    def __init__(self, db: Session):
        self.db = db
        self.repository = ConsorcioRepository(db)
        self.unidad_repository = UnidadRepository(db)
        self.plan_service = PlanService(db)
        self.suscripcion_service = SuscripcionService(db)
        self.suscripcion_repository = SuscripcionRepository(db)

    # =========================
    # CREAR CONSORCIO
    # =========================


    def crear(
        self,
        data: ConsorcioCreate,
        usuario: Usuario
    ) -> Consorcio:

        # Exigir un plan comercial para crear un consorcio
        if data.plan_codigo is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Debés seleccionar un plan para crear un consorcio."
            )

        # Validar el plan comercial
        plan = self.plan_service.obtener(
            data.plan_codigo
        )

        try:
            # La selección es voluntaria, pero una zona informada debe existir
            # y estar activa al momento del alta.
            if data.zona_id is not None:
                zona = self.db.scalar(select(Zona).where(
                    Zona.id == data.zona_id, Zona.estado == "ACTIVA"
                ).with_for_update(read=True))
                if zona is None:
                    raise HTTPException(422, "Elegí una zona activa o continuá sin vincular un barrio.")

            # Crear consorcio pendiente de pago
            consorcio = self.repository.crear(
                nombre=data.nombre,
                direccion=data.direccion,
                usuario_id=usuario.id,
                estado="PENDIENTE_PAGO",
                confirmar=False
            )

            # Crear suscripcion pendiente
            self.suscripcion_repository.crear_pendiente(
                consorcio_id=consorcio.id,
                plan=plan
            )

            registrar_accion_consorcio(
                self.db, usuario.id, "CONSORCIO_CREADO", consorcio.id, consorcio.id
            )

            if data.zona_id is not None:
                registrar_accion_consorcio(
                    self.db, usuario.id, "CONSORCIO_ZONA_VINCULADA", data.zona_id, consorcio.id
                )
                self.db.add(ZonaComercialConsorcio(
                    consorcio_id=consorcio.id, zona_id=data.zona_id
                ))

            # Confirmar toda la transaccion
            self.db.commit()

        except Exception:
            self.db.rollback()
            raise

        self.db.refresh(consorcio)

        return consorcio


        # =========================
    # MIS CONSORCIOS
    # =========================

    def listar_del_usuario(
        self,
        usuario: Usuario
    ) -> list[Consorcio]:

        return self.repository.listar_por_usuario(
            usuario.id
        )


    # =========================
    # OBTENER CONSORCIO
    # =========================

    def obtener_del_usuario(
        self,
        consorcio_id: int,
        usuario: Usuario
    ):

        consorcio = self.repository.buscar_para_usuario(
            consorcio_id,
            usuario.id
        )

        if not consorcio:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Consorcio no encontrado"
            )

        rol = self.repository.obtener_rol_usuario(
            consorcio_id,
            usuario.id
        )

        suscripcion = (
            self.suscripcion_repository.obtener_vigente(
                consorcio_id
            )
        )

        return {
            "id": consorcio.id,
            "nombre": consorcio.nombre,
            "direccion": consorcio.direccion,
            "estado": consorcio.estado,
            "rol": rol,
            "suscripcion_vigente": suscripcion is not None
        }


    # =========================
    # LISTAR MIEMBROS
    # =========================

    def listar_miembros(
        self,
        consorcio_id: int,
        usuario: Usuario
    ):
        consorcio = self.repository.buscar_para_usuario(
            consorcio_id,
            usuario.id
        )

        if not consorcio:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Consorcio no encontrado"
            )

        self.suscripcion_service.validar_acceso(
            consorcio_id
        )

        resultados = self.repository.listar_miembros(
            consorcio_id
        )

        return [
    {
        "id": miembro.id,
        "nombre": miembro.nombre,
        "avatar": miembro.avatar,
        "email": miembro.email,
        "rol": rol,
        "unidad_id": unidad_id
    }
    for miembro, rol, unidad_id in resultados
]

    # =========================
# ASIGNAR UNIDAD A USUARIO
# =========================

    def asignar_unidad(
    self,
    consorcio_id: int,
    usuario_id: int,
    unidad_id: int,
    usuario: Usuario
   ):
    # 1. Verificar administrador
     if not self.repository.es_administrador(
        consorcio_id,
        usuario.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tenés permisos para asignar unidades"
        )
     self.suscripcion_service.validar_acceso(
         consorcio_id
     )

    # 2. Verificar que la unidad pertenezca al consorcio
     unidades = (
        self.unidad_repository
        .listar_por_consorcio(consorcio_id)
     )

     unidad = next(
        (
            unidad
            for unidad in unidades
            if unidad.id == unidad_id
        ),
        None
     )

     if not unidad:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unidad no encontrada en este consorcio"
        )

     # 3. Asignar unidad al usuario
     relacion = self.repository.asignar_unidad(
        consorcio_id=consorcio_id,
        usuario_id=usuario_id,
        unidad_id=unidad_id, actor_id=usuario.id
     )

     if not relacion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario no encontrado"
        )

     return {
        "usuario_id": relacion.usuario_id,
        "consorcio_id": relacion.consorcio_id,
        "unidad_id": relacion.unidad_id,
        "mensaje": "Unidad asignada correctamente"
    }

