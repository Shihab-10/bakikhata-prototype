from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from ..db import get_db
from ..models import Customer, LedgerEntry
from ..dependencies import get_current_context

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/summary")
def summary(db: Session = Depends(get_db), context=Depends(get_current_context)):
    shop = context["shop"]
    total_due = db.query(func.coalesce(func.sum(LedgerEntry.effect_minor), 0)).filter(LedgerEntry.shop_id == shop.id).scalar() or 0
    customer_count = db.query(func.count(Customer.id)).filter(Customer.shop_id == shop.id, Customer.is_archived.is_(False)).scalar() or 0
    try:
        shop_timezone = ZoneInfo(shop.timezone)
    except (ZoneInfoNotFoundError, ValueError):
        shop_timezone = ZoneInfo("Asia/Dhaka")
    today = datetime.now(shop_timezone).date().isoformat()
    today_due = db.query(func.coalesce(func.sum(LedgerEntry.amount_minor), 0)).filter(LedgerEntry.shop_id == shop.id, LedgerEntry.entry_type == "DUE", LedgerEntry.business_date == today).scalar() or 0
    today_payment = db.query(func.coalesce(func.sum(LedgerEntry.amount_minor), 0)).filter(LedgerEntry.shop_id == shop.id, LedgerEntry.entry_type == "PAYMENT", LedgerEntry.business_date == today).scalar() or 0
    return {"shop_name": shop.name, "total_due_minor": int(total_due), "customer_count": int(customer_count), "today_due_minor": int(today_due), "today_payment_minor": int(today_payment)}
