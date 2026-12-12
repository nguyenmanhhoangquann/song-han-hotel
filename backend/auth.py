from functools import wraps
from flask import current_app, g, jsonify, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash

from db import query_one

TOKEN_SALT = "songhan-hotel-auth"


def hash_password(password: str) -> str:
    return generate_password_hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    return check_password_hash(password_hash, password)


def _get_serializer() -> URLSafeTimedSerializer:
    secret = current_app.config.get("SECRET_KEY")
    if not secret:
        raise RuntimeError("FLASK_SECRET_KEY chưa được cấu hình trong biến môi trường.")
    return URLSafeTimedSerializer(secret, salt=TOKEN_SALT)


def create_token(user_id: str, remember_me: bool = False) -> str:
    max_age = (
        current_app.config["TOKEN_MAX_AGE_REMEMBER"]
        if remember_me
        else current_app.config["TOKEN_MAX_AGE_DEFAULT"]
    )
    return _get_serializer().dumps({"uid": user_id, "ttl": max_age})


def decode_token(token: str) -> str | None:
    serializer = _get_serializer()
    max_remember = current_app.config["TOKEN_MAX_AGE_REMEMBER"]
    try:
        payload, timestamp = serializer.loads(token, max_age=max_remember, return_timestamp=True)
    except (BadSignature, SignatureExpired):
        return None

    uid = payload.get("uid") if isinstance(payload, dict) else None
    ttl = payload.get("ttl") if isinstance(payload, dict) else None
    if not uid or not isinstance(ttl, int):
        return None

    # Re-verify against the token's own issued TTL (12h default vs 7d remember-me)
    try:
        serializer.loads(token, max_age=min(ttl, max_remember))
    except (BadSignature, SignatureExpired):
        return None

    _ = timestamp
    return str(uid)


def serialize_user(row: dict) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "username": row["username"],
        "phone": row.get("phone") or "",
        "email": row.get("email") or "",
        "role": row["role"],
        "active": bool(row["active"]),
    }


def _extract_bearer_token() -> str | None:
    header = request.headers.get("Authorization", "")
    if header.startswith("Bearer "):
        token = header[7:].strip()
        return token or None
    return None


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_bearer_token()
        if not token:
            return jsonify({"error": "Vui lòng đăng nhập để tiếp tục."}), 401

        user_id = decode_token(token)
        if not user_id:
            return jsonify({"error": "Phiên đăng nhập đã hết hạn hoặc không hợp lệ."}), 401

        user = query_one(
            "SELECT id, name, username, phone, email, role, active FROM users WHERE id = %s",
            (user_id,),
        )
        if not user:
            return jsonify({"error": "Tài khoản không tồn tại."}), 401
        if not user["active"]:
            return jsonify({"error": "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên."}), 403

        g.current_user = serialize_user(user)
        return fn(*args, **kwargs)

    return wrapper


def require_role(*roles: str):
    def decorator(fn):
        @wraps(fn)
        @require_auth
        def wrapper(*args, **kwargs):
            if g.current_user["role"] not in roles:
                return jsonify({"error": "Bạn không có quyền thực hiện thao tác này."}), 403
            return fn(*args, **kwargs)

        return wrapper

    return decorator
