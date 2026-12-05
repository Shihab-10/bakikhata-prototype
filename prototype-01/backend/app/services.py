from datetime import date
from uuid import uuid4

from sqlalchemy import func
from sqlalchemy.orm import Session

from .models import AuditLog, Customer, LedgerEntry


def customer_balance(db: Session, shop_id: str, customer_id: str) -> int:
    value = (
        db.query(func.coalesce(func.sum(LedgerEntry.effect_minor), 0))
        .filter(
            LedgerEntry.shop_id == shop_id,
            LedgerEntry.customer_id == customer_id,
        )
        .scalar()
    )
    return int(value or 0)


def add_audit(
    db: Session,
    shop_id: str,
    actor_id: str,
    action: str,
    entity_id: str,
    metadata: dict | None = None,
):
    db.add(
        AuditLog(
            id=str(uuid4()),
            shop_id=shop_id,
            actor_id=actor_id,
            action=action,
            entity_id=entity_id,
            metadata_json=metadata or {},
        )
    )


def _clean_optional(value):
    if value is None:
        return None
    cleaned = str(value).strip()
    return cleaned or None


def create_customer(
    db: Session,
    shop_id: str,
    actor_id: str,
    *,
    client_id: str,
    name: str,
    alias=None,
    phone=None,
    area=None,
    notes=None,
):
    client_id = str(client_id).strip()
    name = str(name).strip()
    if not client_id:
        raise ValueError("Customer client ID is required")
    if not name:
        raise ValueError("Customer name is required")

    alias = _clean_optional(alias)
    phone = _clean_optional(phone)
    area = _clean_optional(area)
    notes = _clean_optional(notes)

    existing = (
        db.query(Customer)
        .filter(
            Customer.shop_id == shop_id,
            Customer.client_id == client_id,
        )
        .first()
    )
    if existing:
        existing_payload = (
            existing.name,
            existing.alias,
            existing.phone,
            existing.area,
            existing.notes,
        )
        incoming_payload = (name, alias, phone, area, notes)
        if existing_payload != incoming_payload:
            raise ValueError(
                "Customer client ID was reused with different customer data"
            )
        return existing

    customer = Customer(
        id=str(uuid4()),
        shop_id=shop_id,
        client_id=client_id,
        name=name,
        alias=alias,
        phone=phone,
        area=area,
        notes=notes,
    )
    db.add(customer)
    db.flush()
    add_audit(
        db,
        shop_id,
        actor_id,
        "CUSTOMER_CREATED",
        customer.id,
        {"name": customer.name},
    )
    return customer


def create_ledger_entry(
    db: Session,
    shop_id: str,
    actor_id: str,
    *,
    operation_id: str,
    customer_id: str,
    entry_type: str,
    amount_minor: int,
    business_date: str,
    note=None,
    source="MANUAL",
    device_id=None,
    adjustment_effect_minor=None,
    correction_of_id=None,
    correction_reason=None,
):
    if not isinstance(amount_minor, int) or amount_minor <= 0:
        raise ValueError("Amount must be a positive integer number of paisa")
    if amount_minor > 2_000_000_000:
        raise ValueError("Amount exceeds the supported transaction limit")

    try:
        parsed_date = date.fromisoformat(str(business_date))
    except (TypeError, ValueError):
        raise ValueError("Business date must be a valid YYYY-MM-DD date")
    if parsed_date.isoformat() != business_date:
        raise ValueError("Business date must use YYYY-MM-DD format")

    note = _clean_optional(note)
    source = str(source or "MANUAL").strip().upper()
    if source not in {"MANUAL", "VOICE", "IMPORT"}:
        raise ValueError("Unsupported transaction source")

    if entry_type == "DUE":
        effect = amount_minor
    elif entry_type == "PAYMENT":
        effect = -amount_minor
    elif entry_type == "ADJUST":
        if not isinstance(adjustment_effect_minor, int) or adjustment_effect_minor == 0:
            raise ValueError("Adjustment direction is required")
        if abs(adjustment_effect_minor) != amount_minor:
            raise ValueError("Adjustment amount and balance effect must match")
        effect = adjustment_effect_minor
    else:
        raise ValueError("Unsupported entry type")

    operation_id = str(operation_id).strip()
    if not operation_id:
        raise ValueError("Operation ID is required")

    existing = (
        db.query(LedgerEntry)
        .filter(
            LedgerEntry.shop_id == shop_id,
            LedgerEntry.operation_id == operation_id,
        )
        .first()
    )
    if existing:
        existing_payload = (
            existing.customer_id,
            existing.entry_type,
            existing.amount_minor,
            existing.effect_minor,
            existing.business_date,
            existing.note,
            existing.source,
            existing.correction_of_id,
            existing.correction_reason,
        )
        incoming_payload = (
            customer_id,
            entry_type,
            amount_minor,
            effect,
            business_date,
            note,
            source,
            correction_of_id,
            correction_reason,
        )
        if existing_payload != incoming_payload:
            raise ValueError(
                "Operation ID was reused with different ledger data"
            )
        return existing, False

    customer = (
        db.query(Customer)
        .filter(
            Customer.id == customer_id,
            Customer.shop_id == shop_id,
            Customer.is_archived.is_(False),
        )
        .first()
    )
    if not customer:
        raise ValueError("Customer not found in this shop")

    entry = LedgerEntry(
        id=str(uuid4()),
        shop_id=shop_id,
        customer_id=customer_id,
        operation_id=operation_id,
        entry_type=entry_type,
        amount_minor=amount_minor,
        effect_minor=effect,
        business_date=business_date,
        note=note,
        source=source,
        device_id=device_id,
        correction_of_id=correction_of_id,
        correction_reason=correction_reason,
        actor_id=actor_id,
    )
    db.add(entry)
    db.flush()
    add_audit(
        db,
        shop_id,
        actor_id,
        "LEDGER_ENTRY_CREATED",
        entry.id,
        {
            "customer_id": customer_id,
            "entry_type": entry_type,
            "amount_minor": amount_minor,
        },
    )
    return entry, True
