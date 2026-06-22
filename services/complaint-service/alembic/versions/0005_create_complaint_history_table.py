"""create complaint history table

Revision ID: 0005
Revises: 0004
Create Date: 2026-06-22

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0005"
down_revision: Union[str, None] = "0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "complaint_history",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("complaint_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "old_status",
            sa.Enum(
                "created",
                "assigned",
                "processing",
                "resolved",
                "rejected",
                name="complaintstatus",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column(
            "new_status",
            sa.Enum(
                "created",
                "assigned",
                "processing",
                "resolved",
                "rejected",
                name="complaintstatus",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("changed_by", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["complaint_id"],
            ["complaints.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_complaint_history_complaint_id"),
        "complaint_history",
        ["complaint_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_complaint_history_complaint_id"), table_name="complaint_history"
    )
    op.drop_table("complaint_history")
