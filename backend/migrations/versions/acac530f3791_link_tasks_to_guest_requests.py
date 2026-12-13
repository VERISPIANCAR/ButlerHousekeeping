
"""link tasks to guest requests

Revision ID: acac530f3791
Revises: da6ce7270b93
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "acac530f3791"
down_revision: Union[str, Sequence[str], None] = "da6ce7270b93"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    # Add the column only if it does not already exist.
    columns = {
        column["name"]
        for column in inspector.get_columns("tasks")
    }

    if "guest_request_id" not in columns:
        op.add_column(
            "tasks",
            sa.Column("guest_request_id", sa.Integer(), nullable=True),
        )

    # Add the index only if it does not already exist.
    inspector = sa.inspect(bind)
    indexes = {
        index["name"]
        for index in inspector.get_indexes("tasks")
    }

    if "ix_tasks_guest_request_id" not in indexes:
        op.create_index(
            "ix_tasks_guest_request_id",
            "tasks",
            ["guest_request_id"],
            unique=False,
        )

    # Add the foreign key only if it does not already exist.
    inspector = sa.inspect(bind)
    foreign_keys = inspector.get_foreign_keys("tasks")

    fk_exists = any(
        fk.get("constrained_columns") == ["guest_request_id"]
        and fk.get("referred_table") == "guest_requests"
        and fk.get("referred_columns") == ["id"]
        for fk in foreign_keys
    )

    if not fk_exists:
        if bind.dialect.name == "sqlite":
            # SQLite requires a table rebuild to add a foreign key.
            with op.batch_alter_table(
                "tasks",
                recreate="always",
            ) as batch_op:
                batch_op.create_foreign_key(
                    "fk_tasks_guest_request_id_guest_requests",
                    "guest_requests",
                    ["guest_request_id"],
                    ["id"],
                )
        else:
            op.create_foreign_key(
                "fk_tasks_guest_request_id_guest_requests",
                "tasks",
                "guest_requests",
                ["guest_request_id"],
                ["id"],
            )


def downgrade() -> None:
    bind = op.get_bind()

    if bind.dialect.name == "sqlite":
        with op.batch_alter_table(
            "tasks",
            recreate="always",
        ) as batch_op:
            batch_op.drop_constraint(
                "fk_tasks_guest_request_id_guest_requests",
                type_="foreignkey",
            )
            batch_op.drop_index("ix_tasks_guest_request_id")
            batch_op.drop_column("guest_request_id")
    else:
        op.drop_constraint(
            "fk_tasks_guest_request_id_guest_requests",
            "tasks",
            type_="foreignkey",
        )
        op.drop_index("ix_tasks_guest_request_id", table_name="tasks")
        op.drop_column("tasks", "guest_request_id")
