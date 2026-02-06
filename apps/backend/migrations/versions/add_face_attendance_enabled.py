"""Add face_attendance_enabled to employees

Revision ID: add_face_attendance_enabled
Revises: 
Create Date: 2026-01-19

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_face_attendance_enabled'
down_revision = None  # Update this to your latest migration
branch_labels = None
depends_on = None


def upgrade():
    # Add face_attendance_enabled column to employees table
    bind = op.get_bind()
    from sqlalchemy.engine import reflection
    insp = reflection.Inspector.from_engine(bind)
    cols = [c['name'] for c in insp.get_columns('employees')]
    if 'face_attendance_enabled' not in cols:
        op.add_column('employees', sa.Column('face_attendance_enabled', sa.Boolean(), nullable=False, server_default='false'))


def downgrade():
    op.drop_column('employees', 'face_attendance_enabled')
