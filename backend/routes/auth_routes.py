from flask import Blueprint, g, jsonify, request

from auth import create_token, require_auth, serialize_user, verify_password
from db import query_one

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username") or "").strip().lower()
    password = str(data.get("password") or "")
    remember_me = bool(data.get("rememberMe", False))

    if not username or not password:
        return jsonify({"error": "Vui lòng nhập tên đăng nhập và mật khẩu."}), 400

    user = query_one(
        "SELECT id, name, username, password_hash, role, active FROM users WHERE username = %s",
        (username,),
    )
    if not user or not verify_password(user["password_hash"], password):
        return jsonify({"error": "Tên đăng nhập hoặc mật khẩu không đúng."}), 401

    if not user["active"]:
        return jsonify({"error": "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên."}), 403

    token = create_token(user["id"], remember_me=remember_me)
    return jsonify({"token": token, "user": serialize_user(user)}), 200


@auth_bp.post("/demo-login")
def demo_login():
    data = request.get_json(silent=True) or {}
    role = str(data.get("role") or "").strip().lower()
    if role not in DEMO_ACCOUNTS:
        return jsonify({"error": "Vai trò demo không hợp lệ."}), 400

    username, env_key = DEMO_ACCOUNTS[role]
    demo_password = os.environ.get(env_key, "")
    if not demo_password:
        return jsonify({"error": f"Chưa cấu hình {env_key} trong tệp .env."}), 400

    user = query_one(
        "SELECT id, name, username, password_hash, role, active FROM users WHERE username = %s",
        (username,),
    )
    if not user or not verify_password(user["password_hash"], demo_password):
        return jsonify({"error": "Tài khoản mẫu chưa khớp với .env. Hãy chạy lại seed.py."}), 401

    if not user["active"]:
        return jsonify({"error": "Tài khoản mẫu đang bị khóa."}), 403

    token = create_token(user["id"], remember_me=True)
    return jsonify({"token": token, "user": serialize_user(user)}), 200


@auth_bp.post("/logout")
def logout():
    return jsonify({"ok": True}), 200


@auth_bp.get("/me")
@require_auth
def me():
    return jsonify({"user": g.current_user}), 200
