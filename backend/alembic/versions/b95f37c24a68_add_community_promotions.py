"""Add one editable in-store community promotion per merchant."""
import sqlalchemy as sa
from alembic import op

revision = "b95f37c24a68"
down_revision = "a84e26b13f57"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "promociones_comunitarias",
        sa.Column("comercio_id", sa.Integer(), sa.ForeignKey("comercios.id"), primary_key=True),
        sa.Column("titulo", sa.String(100), nullable=False),
        sa.Column("condiciones", sa.String(500), nullable=False),
        sa.Column("desde", sa.Date(), nullable=False),
        sa.Column("hasta", sa.Date(), nullable=False),
        sa.Column("publicada", sa.Boolean(), nullable=False),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("hasta >= desde", name="chk_promocion_periodo"),
    )


def downgrade():
    if op.get_bind().execute(sa.text("SELECT COUNT(*) FROM promociones_comunitarias")).scalar():
        raise RuntimeError("No se permite eliminar promociones registradas.")
    op.drop_table("promociones_comunitarias")
