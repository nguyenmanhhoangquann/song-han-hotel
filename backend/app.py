from pathlib import Path
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from pymysql.err import MySQLError

from config import Config
from db import close_db, query_one
from routes.auth_routes import auth_bp
from routes.bookings_routes import bookings_bp
from routes.customers_routes import customers_bp
from routes.dashboard_routes import dashboard_bp
from routes.public_routes import public_bp
from routes.rooms_routes import rooms_bp
from routes.settings_routes import settings_bp
from routes.users_routes import users_bp


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=False,
    )

    app.teardown_appcontext(close_db)

    app.register_blueprint(auth_bp)
    app.register_blueprint(public_bp)
    app.register_blueprint(rooms_bp)
    app.register_blueprint(customers_bp)
    app.register_blueprint(bookings_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(settings_bp)

    @app.get("/api/health")
    def health():
        query_one("SELECT 1 AS ok")
        return jsonify({"status": "ok"}), 200

    @app.get("/api/uploads/<path:filename>")
    def serve_uploaded_image(filename: str):
        uploads_dir = Path(__file__).resolve().parent.parent / "public" / "uploads"
        return send_from_directory(uploads_dir, filename)

    @app.errorhandler(413)
    def handle_payload_too_large(_err):
        return jsonify({"error": "Kích thước dữ liệu gửi lên vượt quá giới hạn cho phép."}), 413

    @app.errorhandler(MySQLError)
    def handle_mysql_error(err):
        app.logger.exception("Database error: %s", err)
        return jsonify({"error": "Lỗi kết nối hoặc truy vấn cơ sở dữ liệu MySQL."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=app.config["PORT"], debug=False)
