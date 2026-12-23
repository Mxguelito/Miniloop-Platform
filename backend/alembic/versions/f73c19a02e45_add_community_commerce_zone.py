"""Add optional commercial zone for each consortium."""
from alembic import op
import sqlalchemy as sa

revision = "f73c19a02e45"
down_revision = "e62b89d01f34"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "zonas_comerciales_consorcios",
        sa.Column("consorcio_id", sa.Integer(), primary_key=True),
        sa.Column("zona_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["consorcio_id"], ["consorcios.id"], name="fk_zcc_consorcio"),
        sa.ForeignKeyConstraint(["zona_id"], ["zonas.id"], name="fk_zcc_zona"),
    )


def downgrade():
    op.drop_table("zonas_comerciales_consorcios")
