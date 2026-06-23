"""add coords and perf indexes

Revision ID: 0006
Revises: 0005
Create Date: 2026-06-22

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0006"
down_revision: Union[str, None] = "0005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("complaints", sa.Column("lat", sa.Float(precision=53), nullable=True))
    op.add_column("complaints", sa.Column("lng", sa.Float(precision=53), nullable=True))

    op.create_index(
        "ix_complaints_created_at_desc",
        "complaints",
        [sa.text("created_at DESC")],
    )

    op.create_index(
        "ix_complaint_history_complaint_id_created_at",
        "complaint_history",
        ["complaint_id", sa.text("created_at DESC")],
    )


def downgrade() -> None:
    op.drop_index("ix_complaint_history_complaint_id_created_at", table_name="complaint_history")
    op.drop_index("ix_complaints_created_at_desc", table_name="complaints")
    op.drop_column("complaints", "lng")
    op.drop_column("complaints", "lat")
