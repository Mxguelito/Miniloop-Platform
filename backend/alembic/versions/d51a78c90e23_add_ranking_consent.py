from alembic import op
import sqlalchemy as sa
revision = "d51a78c90e23"
down_revision = "c40f67b89d12"
branch_labels = None
depends_on = None

def upgrade():
    op.add_column("usuarios_consorcios", sa.Column("ranking_voluntario", sa.Boolean(), server_default=sa.false(), nullable=False))

def downgrade():
    op.drop_column("usuarios_consorcios", "ranking_voluntario")
