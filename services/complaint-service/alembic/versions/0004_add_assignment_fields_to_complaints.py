"""add assignment fields to complaints

Revision ID: 0004
Revises: 0003
Create Date: 2026-06-22

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0004"
down_revision: Union[str, None] = "0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "complaints",
        sa.Column("assigned_to", postgresql.UUID(as_uuid=True), nullable=True),
    )
    op.add_column(
        "complaints",
        sa.Column("assigned_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index(
        op.f("ix_complaints_assigned_to"),
        "complaints",
        ["assigned_to"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_complaints_assigned_to"), table_name="complaints")
    op.drop_column("complaints", "assigned_at")
    op.drop_column("complaints", "assigned_to")
