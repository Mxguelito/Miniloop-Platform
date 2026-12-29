from sqlalchemy.orm import Session

from models.usuario import Usuario


class UsuarioRepository:

    def __init__(self, db: Session):
        self.db = db

    def crear(
        self,
        nombre: str,
        email: str,
        password_hash: str
    ) -> Usuario:

        usuario = Usuario(
            nombre=nombre,
            email=email,
            password_hash=password_hash,
            estado="ACTIVO"
        )

        self.db.add(usuario)
        self.db.commit()
        self.db.refresh(usuario)

        return usuario

    def buscar_por_email(self, email: str) -> Usuario | None:
        return (
            self.db.query(Usuario)
            .filter(Usuario.email == email)
            .first()
        )

    def bloquear_para_mfa(self, usuario_id: int) -> Usuario | None:
        return (self.db.query(Usuario).filter(Usuario.id == usuario_id)
                .populate_existing().with_for_update().first())

    def confirmar_mfa(self) -> None:
        self.db.commit()

    def listar(self) -> list[Usuario]:
        return self.db.query(Usuario).all()

        # =========================
    # ACTUALIZAR PERFIL
    # =========================

    def actualizar_perfil(
        self,
        usuario: Usuario,
        nombre: str,
        email: str
    ) -> Usuario:

        from services.auditoria_admin_service import registrar_accion_admin

        # Record change classes, never old/new name or email values.
        try:
            if usuario.nombre != nombre:
                registrar_accion_admin(self.db, usuario.id, "USUARIO_NOMBRE_MODIFICADO", usuario.id)
                usuario.nombre = nombre
            if usuario.email != email:
                registrar_accion_admin(self.db, usuario.id, "USUARIO_EMAIL_MODIFICADO", usuario.id)
                usuario.email = email
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        self.db.refresh(usuario)
        return usuario
