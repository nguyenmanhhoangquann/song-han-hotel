import re
import uuid
from flask import Blueprint, g, jsonify, request
from pymysql.err import IntegrityError

from auth import hash_password, require_role, serialize_user
from db import execute, query_all, query_one

users_bp = Blueprint("users", __name__, url_prefix="/api/users")

ROLES = ("admin", "staff")
USERNAME_RE = re.compile(r"^[a-z0-9]+(\.[a-z0-9]+)*$")
MIN_PASSWORD_LENGTH = 6


def _validate_user_payload(data: dict, require_password: bool) -> tuple[dict | None, dict]:
    errors: dict[str, str] = {}
    name = str(data.get("name") or "").strip()
    username = str(data.get("username") or "").strip().lower()
    role = str(data.get("role") or "staff").strip()
    active = bool(data.get("active", True))
    password = str(data.get("password") or "")

    if len(name) < 2:
        errors["name"] = "Vui lòng nhập họ và tên."
    if len(username) < 3 or not USERNAME_RE.match(username):
        errors["username"] = "Tên đăng nhập từ 3 ký tự, chỉ gồm chữ thường, số và dấu chấm."
    if role not in ROLES:
        errors["role"] = "Vai trò không hợp lệ."

    if require_password:
        if len(password) < MIN_PASSWORD_LENGTH:
            errors["password"] = f"Mật khẩu phải có ít nhất {MIN_PASSWORD_LENGTH} ký tự."
    elif password and len(password) < MIN_PASSWORD_LENGTH:
        errors["password"] = f"Mật khẩu mới phải có ít nhất {MIN_PASSWORD_LENGTH} ký tự."

    if errors:
        return None, errors

    return {
        "name": name,
        "username": username,
        "role": role,
        "active": 1 if active else 0,
        "password": password,
    }, {}


@users_bp.get("")
@require_role("admin")
def list_users():
    q = (request.args.get("q") or "").strip().lower()
    if q:
        like = f"%{q}%"
        rows = query_all(
            """
            SELECT id, name, username, role, active
            FROM users
            WHERE LOWER(name) LIKE %s OR LOWER(username) LIKE %s
            ORDER BY created_at ASC, id ASC
            """,
            (like, like),
        )
    else:
        rows = query_all("SELECT id, name, username, role, active FROM users ORDER BY created_at ASC, id ASC")
    return jsonify([serialize_user(row) for row in rows]), 200


@users_bp.post("")
@require_role("admin")
def create_user():
    data = request.get_json(silent=True) or {}
    cleaned, errors = _validate_user_payload(data, require_password=True)
    if errors or cleaned is None:
        first_msg = next(iter(errors.values()), "Dữ liệu người dùng không hợp lệ.")
        return jsonify({"error": first_msg, "errors": errors}), 400

    dup = query_one("SELECT id FROM users WHERE username = %s", (cleaned["username"],))
    if dup:
        msg = "Tên đăng nhập đã được sử dụng."
        return jsonify({"error": msg, "errors": {"username": msg}}), 409

    user_id = f"usr-{uuid.uuid4().hex[:8]}"
    try:
        execute(
            """
            INSERT INTO users (id, name, username, password_hash, role, active)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (
                user_id,
                cleaned["name"],
                cleaned["username"],
                hash_password(cleaned["password"]),
                cleaned["role"],
                cleaned["active"],
            ),
        )
    except IntegrityError:
        return jsonify({"error": "Tên đăng nhập đã được sử dụng."}), 409

    created = query_one("SELECT id, name, username, role, active FROM users WHERE id = %s", (user_id,))
    return jsonify(serialize_user(created)), 201


@users_bp.put("/<user_id>")
@require_role("admin")
def update_user(user_id: str):
    existing = query_one("SELECT id, name, username, role, active FROM users WHERE id = %s", (user_id,))
    if not existing:
        return jsonify({"error": "Không tìm thấy người dùng."}), 404

    data = request.get_json(silent=True) or {}
    cleaned, errors = _validate_user_payload(data, require_password=False)
    if errors or cleaned is None:
        first_msg = next(iter(errors.values()), "Dữ liệu người dùng không hợp lệ.")
        return jsonify({"error": first_msg, "errors": errors}), 400

    if user_id == g.current_user["id"] and (cleaned["active"] == 0 or cleaned["role"] != "admin"):
        return jsonify({"error": "Không thể tự khóa hoặc hạ quyền tài khoản đang đăng nhập."}), 400

    dup = query_one("SELECT id FROM users WHERE username = %s AND id <> %s", (cleaned["username"], user_id))
    if dup:
        msg = "Tên đăng nhập đã được sử dụng."
        return jsonify({"error": msg, "errors": {"username": msg}}), 409

    if cleaned["password"]:
        execute(
            """
            UPDATE users
            SET name = %s, username = %s, password_hash = %s, role = %s, active = %s
            WHERE id = %s
            """,
            (
                cleaned["name"],
                cleaned["username"],
                hash_password(cleaned["password"]),
                cleaned["role"],
                cleaned["active"],
                user_id,
            ),
        )
    else:
        execute(
            """
            UPDATE users
            SET name = %s, username = %s, role = %s, active = %s
            WHERE id = %s
            """,
            (
                cleaned["name"],
                cleaned["username"],
                cleaned["role"],
                cleaned["active"],
                user_id,
            ),
        )

    updated = query_one("SELECT id, name, username, role, active FROM users WHERE id = %s", (user_id,))
    return jsonify(serialize_user(updated)), 200


@users_bp.delete("/<user_id>")
@require_role("admin")
def delete_user(user_id: str):
    if user_id == g.current_user["id"]:
        return jsonify({"error": "Không thể xóa tài khoản đang đăng nhập."}), 400

    existing = query_one("SELECT id FROM users WHERE id = %s", (user_id,))
    if not existing:
        return jsonify({"error": "Không tìm thấy người dùng."}), 404

    execute("DELETE FROM users WHERE id = %s", (user_id,))
    return jsonify({"ok": True}), 200
