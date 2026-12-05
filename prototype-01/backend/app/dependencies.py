from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
import jwt
from .db import get_db
from .models import User, Shop, Membership
from .security import decode_access_token

bearer_scheme = HTTPBearer()

def get_current_context(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme), db: Session = Depends(get_db)):
    token = credentials.credentials
    unauthorized = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session", headers={"WWW-Authenticate": "Bearer"})
    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")
        shop_id = payload.get("shop_id")
        if not user_id or not shop_id:
            raise unauthorized
    except (jwt.PyJWTError, ValueError, TypeError):
        raise unauthorized
    user = db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
    shop = db.query(Shop).filter(Shop.id == shop_id, Shop.status == "ACTIVE").first()
    membership = db.query(Membership).filter(Membership.user_id == user_id, Membership.shop_id == shop_id, Membership.active.is_(True)).first()
    if not user or not shop or not membership:
        raise unauthorized
    return {"user": user, "shop": shop, "membership": membership}

def get_current_user(context=Depends(get_current_context)):
    return context["user"]

def get_current_shop(context=Depends(get_current_context)):
    return context["shop"]
