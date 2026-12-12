import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent

load_dotenv(BASE_DIR / ".env")
load_dotenv(ROOT_DIR / ".env")


class Config:
    SECRET_KEY = os.environ.get("FLASK_SECRET_KEY", "")
    DB_HOST = os.environ.get("DB_HOST", "127.0.0.1")
    DB_PORT = int(os.environ.get("DB_PORT", "3306"))
    DB_USER = os.environ.get("DB_USER", "root")
    DB_PASSWORD = os.environ.get("DB_PASSWORD", "")
    DB_NAME = os.environ.get("DB_NAME", "songhan_hotel")
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(",")
        if origin.strip()
    ]
    PORT = int(os.environ.get("BACKEND_PORT", os.environ.get("PORT", "5000")))
    TOKEN_MAX_AGE_DEFAULT = int(os.environ.get("TOKEN_MAX_AGE_DEFAULT", str(12 * 3600)))
    TOKEN_MAX_AGE_REMEMBER = int(os.environ.get("TOKEN_MAX_AGE_REMEMBER", str(7 * 24 * 3600)))

    # Booking deposit hold window (minutes). Bank/QR info is configured by admin in MySQL payment_settings.
    BOOKING_HOLD_MINUTES = int(os.environ.get("BOOKING_HOLD_MINUTES", "30"))

    # Anti-spam & request hardening (6 MB max to support room/hero image uploads)
    MAX_CONTENT_LENGTH = int(os.environ.get("MAX_CONTENT_LENGTH", str(6 * 1024 * 1024)))
    PUBLIC_RATE_LIMIT_MAX_REQUESTS = int(os.environ.get("PUBLIC_RATE_LIMIT_MAX_REQUESTS", "5"))
    PUBLIC_RATE_LIMIT_WINDOW_SECONDS = int(os.environ.get("PUBLIC_RATE_LIMIT_WINDOW_SECONDS", "300"))
    MAX_PENDING_BOOKINGS_PER_PHONE = int(os.environ.get("MAX_PENDING_BOOKINGS_PER_PHONE", "2"))
