from datetime import date, timedelta
from flask import Blueprint, jsonify, request

from auth import require_role
from booking_utils import release_expired_holds
from db import get_db, query_all, query_one
from routes.bookings_routes import serialize_booking

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")


def _month_bounds(today: date) -> tuple[date, date]:
    month_start = today.replace(day=1)
    if today.month == 12:
        next_month = date(today.year + 1, 1, 1)
    else:
        next_month = date(today.year, today.month + 1, 1)
    return month_start, next_month - timedelta(days=1)


def _resolve_range(range_param: str, start_raw: str | None, end_raw: str | None, today: date) -> tuple[date, date] | None:
    if start_raw or end_raw:
        try:
            start = date.fromisoformat(start_raw or "")
            end = date.fromisoformat(end_raw or "")
        except ValueError:
            return None
        if end < start:
            return None
        return start, end

    if range_param == "month":
        return _month_bounds(today)
    if range_param == "30d":
        return today - timedelta(days=29), today
    return today - timedelta(days=6), today


def _calculate_daily_revenue(bookings: list[dict], start: date, end: date) -> list[dict]:
    parsed = []
    for row in bookings:
        if row["status"] in ("pending", "cancelled", "expired"):
            continue
        ci = row["check_in"] if isinstance(row["check_in"], date) else date.fromisoformat(str(row["check_in"]))
        co = row["check_out"] if isinstance(row["check_out"], date) else date.fromisoformat(str(row["check_out"]))
        parsed.append((ci, co, int(row["price_per_night"])))

    points = []
    current = start
    while current <= end:
        day_revenue = sum(price for ci, co, price in parsed if ci <= current < co)
        points.append(
            {
                "date": current.isoformat(),
                "label": current.strftime("%d/%m"),
                "revenue": day_revenue,
            }
        )
        current += timedelta(days=1)
    return points


@dashboard_bp.get("")
@require_role("admin")
def get_dashboard():
    today = date.today()
    range_param = (request.args.get("range") or "7d").strip()
    start_raw = request.args.get("start")
    end_raw = request.args.get("end")

    bounds = _resolve_range(range_param, start_raw, end_raw, today)
    if bounds is None:
        return jsonify({"error": "Khoảng ngày thống kê không hợp lệ."}), 400
    range_start, range_end = bounds

    conn = get_db()
    with conn.cursor() as cur:
        if release_expired_holds(cur):
            conn.commit()

    room_rows = query_all("SELECT status, COUNT(*) AS cnt FROM rooms GROUP BY status")
    room_counts = {"available": 0, "occupied": 0, "maintenance": 0, "inactive": 0}
    for row in room_rows:
        if row["status"] in room_counts:
            room_counts[row["status"]] = int(row["cnt"])
    active_rooms = room_counts["available"] + room_counts["occupied"] + room_counts["maintenance"]
    occupancy_rate = round((room_counts["occupied"] / active_rooms) * 100) if active_rooms > 0 else 0

    booking_status_rows = query_all("SELECT status, COUNT(*) AS cnt FROM bookings GROUP BY status")
    status_counts = {
        "pending": 0,
        "deposit_reported": 0,
        "confirmed": 0,
        "checked_in": 0,
        "checked_out": 0,
        "cancelled": 0,
        "expired": 0,
    }
    for row in booking_status_rows:
        if row["status"] in status_counts:
            status_counts[row["status"]] = int(row["cnt"])
    total_bookings = sum(status_counts.values())

    # Financials: only count bookings where guest reported deposit or staff confirmed (ignore accidental pending clicks)
    booking_totals = query_one(
        """
        SELECT
          COALESCE(SUM(total_price), 0) AS total_booking_value,
          COALESCE(SUM(GREATEST(total_price - paid_amount, 0)), 0) AS receivable_amount
        FROM bookings
        WHERE status NOT IN ('pending', 'cancelled', 'expired')
        """
    )
    payment_totals = query_one(
        """
        SELECT
          COALESCE(SUM(CASE WHEN payment_type IN ('deposit', 'balance') THEN amount ELSE -amount END), 0) AS collected_amount
        FROM payments
        """
    )
    total_booking_value = int(booking_totals["total_booking_value"] or 0)
    collected_amount = max(0, int(payment_totals["collected_amount"] or 0))
    receivable_amount = int(booking_totals["receivable_amount"] or 0)

    month_start, month_end = _month_bounds(today)
    query_start = min(range_start, month_start)
    query_end = max(range_end, month_end)

    revenue_bookings = query_all(
        """
        SELECT check_in, check_out, price_per_night, status
        FROM bookings
        WHERE status NOT IN ('pending', 'cancelled', 'expired')
          AND check_in <= %s
          AND check_out > %s
        """,
        (query_end.isoformat(), query_start.isoformat()),
    )
    daily_revenue = _calculate_daily_revenue(revenue_bookings, range_start, range_end)
    monthly_points = _calculate_daily_revenue(revenue_bookings, month_start, month_end)

    recent_rows = query_all(
        """
        SELECT b.*, c.name AS customer_name, r.number AS room_number
        FROM bookings b
        JOIN customers c ON c.id = b.customer_id
        JOIN rooms r ON r.id = b.room_id
        ORDER BY b.created_at DESC, b.code DESC
        LIMIT 6
        """
    )
    recent_bookings = [
        {
            **serialize_booking(row),
            "customerName": row["customer_name"],
            "roomNumber": row["room_number"],
        }
        for row in recent_rows
    ]

    return jsonify(
        {
            "today": today.isoformat(),
            "rooms": {
                "total": active_rooms,
                "available": room_counts["available"],
                "occupied": room_counts["occupied"],
                "maintenance": room_counts["maintenance"],
                "inactive": room_counts["inactive"],
                "occupancyRate": occupancy_rate,
            },
            "bookings": {
                "total": total_bookings,
                "byStatus": status_counts,
            },
            "financials": {
                "totalBookingValue": total_booking_value,
                "collectedAmount": collected_amount,
                "receivableAmount": receivable_amount,
            },
            "monthlyRevenue": sum(point["revenue"] for point in monthly_points),
            "revenueRange": {
                "start": range_start.isoformat(),
                "end": range_end.isoformat(),
                "total": sum(point["revenue"] for point in daily_revenue),
                "points": daily_revenue,
            },
            "recentBookings": recent_bookings,
        }
    ), 200
