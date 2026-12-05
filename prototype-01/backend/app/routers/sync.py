from datetime import datetime, timezone
from uuid import uuid4
import hashlib
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import SyncOperation, Customer, LedgerEntry
from ..schemas import SyncPushIn
from ..dependencies import get_current_context
from ..services import create_customer, create_ledger_entry

router = APIRouter(prefix="/sync", tags=["Offline Sync"])

@router.post("/push")
def push_operations(payload: SyncPushIn, db: Session = Depends(get_db), context=Depends(get_current_context)):
    shop, user = context["shop"], context["user"]
    results = []
    for op in payload.operations:
        canonical_payload = json.dumps({"operation_type": op.operation_type, "payload": op.payload}, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        payload_hash = hashlib.sha256(canonical_payload.encode("utf-8")).hexdigest()
        existing_op = db.query(SyncOperation).filter(SyncOperation.shop_id == shop.id, SyncOperation.operation_id == op.operation_id).first()
        if existing_op:
            if existing_op.payload_hash != payload_hash:
                results.append({"operation_id": op.operation_id, "status": "CONFLICT", "message": "Operation ID was reused with a different payload."})
            else:
                r = existing_op.result_json or {}
                results.append({"operation_id": op.operation_id, "status": "ALREADY_APPLIED", **r})
            continue
        try:
            if op.operation_type == "CUSTOMER_CREATE":
                p = op.payload
                customer = create_customer(db, shop.id, user.id, client_id=str(p["client_id"]), name=str(p["name"]), alias=p.get("alias"), phone=p.get("phone"), area=p.get("area"), notes=p.get("notes"))
                result = {"entity_type": "CUSTOMER", "entity_id": customer.id, "client_id": customer.client_id}
            elif op.operation_type == "LEDGER_CREATE":
                p = op.payload
                customer = db.query(Customer).filter(Customer.shop_id == shop.id, Customer.client_id == str(p["customer_client_id"]), Customer.is_archived.is_(False)).first()
                if not customer:
                    raise ValueError("Customer is not synced yet. Retry after customer sync.")
                entry, _ = create_ledger_entry(db, shop.id, user.id, operation_id=op.operation_id, customer_id=customer.id, entry_type=str(p["entry_type"]), amount_minor=int(p["amount_minor"]), business_date=str(p["business_date"]), note=p.get("note"), source=str(p.get("source", "MANUAL")), device_id=payload.device_id)
                result = {"entity_type": "LEDGER_ENTRY", "entity_id": entry.id, "client_id": None}
            else:
                raise ValueError("Unsupported operation")
            record = SyncOperation(id=str(uuid4()), shop_id=shop.id, operation_id=op.operation_id, operation_type=op.operation_type, payload_hash=payload_hash, status="APPLIED", result_json=result)
            db.add(record)
            db.commit()
            results.append({"operation_id": op.operation_id, "status": "APPLIED", **result})
        except Exception as exc:
            db.rollback()
            results.append({"operation_id": op.operation_id, "status": "RETRY", "message": str(exc)[:240]})
    return {"results": results, "server_time": datetime.now(timezone.utc).isoformat()}

@router.get("/status")
def sync_status(context=Depends(get_current_context), db: Session = Depends(get_db)):
    shop = context["shop"]
    return {"shop_id": shop.id, "last_server_time": datetime.now(timezone.utc).isoformat(), "status": "AVAILABLE"}
