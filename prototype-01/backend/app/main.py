from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .db import Base, engine, SessionLocal
from . import models
from .routers import auth, customers, ledger, sync, dashboard

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    # Seed a configurable free trial plan for new shops.
    from .models import Plan
    from uuid import uuid4
    db = SessionLocal()
    try:
        if not db.query(Plan).filter(Plan.code == "TRIAL").first():
            db.add(Plan(id=str(uuid4()), code="TRIAL", name="Trial", monthly_price_minor=0, entitlements={"voice_entry": True, "data_export": True, "multi_device": False}))
            db.commit()
    finally:
        db.close()
    yield

app = FastAPI(title=settings.app_name, version="0.1.0", description="Bangla-first, tenant-scoped digital credit ledger API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origin_list if settings.cors_origin_list != ["*"] else ["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok", "service": settings.app_name}

app.include_router(auth.router, prefix="/api/v1")
app.include_router(customers.router, prefix="/api/v1")
app.include_router(ledger.router, prefix="/api/v1")
app.include_router(sync.router, prefix="/api/v1")
app.include_router(dashboard.router, prefix="/api/v1")
