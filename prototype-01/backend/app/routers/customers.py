from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from ..db import get_db
from ..models import Customer, LedgerEntry
from ..schemas import CustomerCreate, CustomerUpdate
from ..dependencies import get_current_context
from ..services import create_customer, customer_balance, add_audit

router = APIRouter(prefix="/customers", tags=["Customers"])

@router.get("")
def list_customers(q: str | None = Query(default=None), include_archived: bool = False, db: Session = Depends(get_db), context=Depends(get_current_context)):
    shop = context["shop"]
    query = db.query(Customer).filter(Customer.shop_id == shop.id)
    if not include_archived:
        query = query.filter(Customer.is_archived.is_(False))
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(or_(Customer.name.ilike(term), Customer.alias.ilike(term), Customer.phone.ilike(term), Customer.area.ilike(term)))
    rows = query.order_by(Customer.name.asc()).all()
    return [{"id": c.id, "client_id": c.client_id, "name": c.name, "alias": c.alias, "phone": c.phone, "area": c.area, "is_archived": c.is_archived, "balance_minor": customer_balance(db, shop.id, c.id)} for c in rows]

@router.post("", status_code=201)
def add_customer(payload: CustomerCreate, db: Session = Depends(get_db), context=Depends(get_current_context)):
    shop, user = context["shop"], context["user"]
    try:
        customer = create_customer(
            db,
            shop.id,
            user.id,
            client_id=payload.client_id,
            name=payload.name,
            alias=payload.alias,
            phone=payload.phone,
            area=payload.area,
            notes=payload.notes,
        )
        db.commit()
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=str(exc))
    return {"id": customer.id, "client_id": customer.client_id, "name": customer.name, "alias": customer.alias, "phone": customer.phone, "area": customer.area, "balance_minor": customer_balance(db, shop.id, customer.id)}

@router.get("/{customer_id}")
def get_customer(customer_id: str, db: Session = Depends(get_db), context=Depends(get_current_context)):
    shop = context["shop"]
    c = db.query(Customer).filter(Customer.id == customer_id, Customer.shop_id == shop.id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    return {"id": c.id, "client_id": c.client_id, "name": c.name, "alias": c.alias, "phone": c.phone, "area": c.area, "notes": c.notes, "balance_minor": customer_balance(db, shop.id, c.id), "is_archived": c.is_archived}

@router.patch("/{customer_id}")
def update_customer(customer_id: str, payload: CustomerUpdate, db: Session = Depends(get_db), context=Depends(get_current_context)):
    shop, user = context["shop"], context["user"]
    c = db.query(Customer).filter(Customer.id == customer_id, Customer.shop_id == shop.id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(c, key, value)
    add_audit(db, shop.id, user.id, "CUSTOMER_UPDATED", c.id, payload.model_dump(exclude_unset=True))
    db.commit()
    return {"ok": True}

@router.get("/{customer_id}/ledger")
def customer_ledger(customer_id: str, db: Session = Depends(get_db), context=Depends(get_current_context)):
    shop = context["shop"]
    c = db.query(Customer).filter(Customer.id == customer_id, Customer.shop_id == shop.id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    entries = db.query(LedgerEntry).filter(LedgerEntry.shop_id == shop.id, LedgerEntry.customer_id == c.id).order_by(LedgerEntry.business_date.asc(), LedgerEntry.created_at.asc()).all()
    running = 0
    output=[]
    for e in entries:
        running += e.effect_minor
        output.append({"id":e.id,"customer_id":e.customer_id,"operation_id":e.operation_id,"entry_type":e.entry_type,"amount_minor":e.amount_minor,"effect_minor":e.effect_minor,"business_date":e.business_date,"note":e.note,"source":e.source,"created_at":e.created_at.isoformat(),"running_balance_minor":running})
    output.reverse()
    return {"customer": {"id": c.id, "name": c.name, "alias": c.alias, "phone": c.phone, "area": c.area, "balance_minor": running}, "entries": output}
