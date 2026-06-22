"""add department_code to complaints

Revision ID: 0003
Revises: 0002
Create Date: 2026-06-22

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "complaints",
        sa.Column("department_code", sa.String(64), nullable=True),
    )
    op.create_index(
        op.f("ix_complaints_department_code"),
        "complaints",
        ["department_code"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_complaints_department_code"), table_name="complaints")
    op.drop_column("complaints", "department_code")
