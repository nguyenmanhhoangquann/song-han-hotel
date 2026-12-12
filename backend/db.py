import pymysql
from pymysql.cursors import DictCursor
from flask import current_app, g


def create_connection(database: str | None = None):
    db_name = current_app.config["DB_NAME"] if database is None else database
    return pymysql.connect(
        host=current_app.config["DB_HOST"],
        port=current_app.config["DB_PORT"],
        user=current_app.config["DB_USER"],
        password=current_app.config["DB_PASSWORD"],
        database=db_name or None,
        charset="utf8mb4",
        cursorclass=DictCursor,
        autocommit=False,
    )


def get_db():
    if "db" not in g:
        g.db = create_connection()
    return g.db


def close_db(_error=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def query_all(sql: str, params=()):
    conn = get_db()
    with conn.cursor() as cur:
        cur.execute(sql, params)
        return cur.fetchall()


def query_one(sql: str, params=()):
    conn = get_db()
    with conn.cursor() as cur:
        cur.execute(sql, params)
        return cur.fetchone()


def execute(sql: str, params=(), commit: bool = True) -> int:
    conn = get_db()
    try:
        with conn.cursor() as cur:
            rowcount = cur.execute(sql, params)
        if commit:
            conn.commit()
        return rowcount
    except Exception:
        if commit:
            conn.rollback()
        raise
