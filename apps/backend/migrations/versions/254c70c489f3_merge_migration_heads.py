"""merge_migration_heads

Revision ID: 254c70c489f3
Revises: 8318c653b739, add_face_attendance_enabled
Create Date: 2026-01-19 15:16:58.142925

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '254c70c489f3'
down_revision: Union[str, Sequence[str], None] = ('8318c653b739', 'add_face_attendance_enabled')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
