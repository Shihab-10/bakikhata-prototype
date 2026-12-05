from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from ..db import get_db
from ..models import User, Shop, Membership, Plan, Subscription
from ..schemas import RegisterIn, LoginIn
from ..security import hash_password, verify_password, create_access_token
from ..dependencies import get_current_context
from datetime import datetime, timezone

router = APIRouter(prefix="/auth", tags=["Authentication"])

def token_payload(user: User, shop: Shop):
    return {"access_token": create_access_token(user_id=user.id, shop_id=shop.id), "token_type": "bearer", "user": {"id": user.id, "name": user.name, "phone": user.phone}, "shop": {"id": shop.id, "name": shop.name}}

@router.post("/register")
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    phone = payload.phone.strip().replace(" ", "")
    if db.query(User).filter(User.phone == phone).first():
        raise HTTPException(status_code=409, detail="এই মোবাইল নম্বরে আগে থেকেই অ্যাকাউন্ট আছে")
    user = User(id=str(uuid4()), name=payload.owner_name.strip(), phone=phone, password_hash=hash_password(payload.password))
    shop = Shop(id=str(uuid4()), name=payload.shop_name.strip())
    membership = Membership(id=str(uuid4()), user_id=user.id, shop_id=shop.id, role="OWNER")
    plan = db.query(Plan).filter(Plan.code == "TRIAL").first()
    if not plan:
        plan = Plan(id=str(uuid4()), code="TRIAL", name="Trial", monthly_price_minor=0, entitlements={"voice_entry": True, "data_export": True, "multi_device": False})
        db.add(plan)
        db.flush()
    subscription = Subscription(id=str(uuid4()), shop_id=shop.id, plan_id=plan.id, status="TRIAL", starts_at=datetime.now(timezone.utc), expires_at=None)
    db.add_all([user, shop, membership, subscription])
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="এই মোবাইল নম্বরে আগে থেকেই অ্যাকাউন্ট আছে",
        )
    return token_payload(user, shop)

@router.post("/login")
def login(payload: LoginIn, db: Session = Depends(get_db)):
    phone = payload.phone.strip().replace(" ", "")
    user = db.query(User).filter(User.phone == phone, User.is_active.is_(True)).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="মোবাইল নম্বর অথবা পাসওয়ার্ড সঠিক নয়")
    membership = db.query(Membership).filter(Membership.user_id == user.id, Membership.active.is_(True)).first()
    if not membership:
        raise HTTPException(status_code=403, detail="এই অ্যাকাউন্টের কোনো সক্রিয় দোকান নেই")
    shop = db.query(Shop).filter(Shop.id == membership.shop_id, Shop.status == "ACTIVE").first()
    if not shop:
        raise HTTPException(status_code=403, detail="দোকানটি সক্রিয় নেই")
    return token_payload(user, shop)

@router.get("/me")
def me(context=Depends(get_current_context)):
    user, shop, membership = context["user"], context["shop"], context["membership"]
    return {"user": {"id": user.id, "name": user.name, "phone": user.phone, "role": membership.role}, "shop": {"id": shop.id, "name": shop.name}}
