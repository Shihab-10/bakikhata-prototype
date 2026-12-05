from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import LedgerEntry, Customer
from ..schemas import LedgerCreate
from ..dependencies import get_current_context
from ..services import create_ledger_entry, customer_balance

router = APIRouter(prefix="/ledger", tags=["Ledger"])

def serialize(e, running=None):
    return {"id":e.id,"customer_id":e.customer_id,"operation_id":e.operation_id,"entry_type":e.entry_type,"amount_minor":e.amount_minor,"effect_minor":e.effect_minor,"business_date":e.business_date,"note":e.note,"source":e.source,"created_at":e.created_at.isoformat(),"running_balance_minor":running}

@router.get("")
def list_ledger(customer_id: str | None = None, limit: int = Query(default=100, ge=1, le=500), db: Session = Depends(get_db), context=Depends(get_current_context)):
    shop = context["shop"]
    q = db.query(LedgerEntry).filter(LedgerEntry.shop_id == shop.id)
    if customer_id:
        # Explicitly verify tenant ownership before filtering.
        c = db.query(Customer).filter(Customer.id == customer_id, Customer.shop_id == shop.id).first()
        if not c:
            raise HTTPException(status_code=404, detail="Customer not found")
        q = q.filter(LedgerEntry.customer_id == customer_id)
    rows = q.order_by(LedgerEntry.business_date.desc(), LedgerEntry.created_at.desc()).limit(limit).all()
    return [serialize(e) for e in rows]

@router.post("", status_code=201)
def add_ledger(payload: LedgerCreate, db: Session = Depends(get_db), context=Depends(get_current_context)):
    shop, user = context["shop"], context["user"]
    try:
        entry, created = create_ledger_entry(db, shop.id, user.id, operation_id=payload.operation_id, customer_id=payload.customer_id, entry_type=payload.entry_type, amount_minor=payload.amount_minor, business_date=payload.business_date, note=payload.note, source=payload.source, device_id=payload.device_id, adjustment_effect_minor=payload.adjustment_effect_minor)
        db.commit()
        return {**serialize(entry), "created": created, "balance_minor": customer_balance(db, shop.id, payload.customer_id)}
    except ValueError as exc:
        db.rollback()
        status_code = 409 if "was reused" in str(exc) else 400
        raise HTTPException(status_code=status_code, detail=str(exc))

@router.post("/{entry_id}/reverse")
def reverse_entry(entry_id: str, reason: str, db: Session = Depends(get_db), context=Depends(get_current_context)):
    shop, user = context["shop"], context["user"]
    original = db.query(LedgerEntry).filter(LedgerEntry.id == entry_id, LedgerEntry.shop_id == shop.id).first()
    if not original:
        raise HTTPException(status_code=404, detail="Entry not found")
    if not reason.strip():
        raise HTTPException(status_code=400, detail="Correction reason is required")
    if original.correction_of_id:
        raise HTTPException(status_code=409, detail="A correction entry cannot be reversed in this prototype")
    existing_correction = (
        db.query(LedgerEntry)
        .filter(
            LedgerEntry.shop_id == shop.id,
            LedgerEntry.correction_of_id == original.id,
        )
        .first()
    )
    if existing_correction:
        raise HTTPException(status_code=409, detail="This ledger entry has already been reversed")
    try:
        entry, _ = create_ledger_entry(
            db,
            shop.id,
            user.id,
            operation_id=str(uuid4()),
            customer_id=original.customer_id,
            entry_type="ADJUST",
            amount_minor=original.amount_minor,
            adjustment_effect_minor=-original.effect_minor,
            business_date=original.business_date,
            note=f"Correction of {original.id}",
            source="MANUAL",
            correction_of_id=original.id,
            correction_reason=reason.strip(),
        )
        db.commit()
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc))
    return {**serialize(entry), "balance_minor": customer_balance(db, shop.id, original.customer_id)}
