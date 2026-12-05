import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base
from app.models import Customer, Shop, User
from app.schemas import CustomerUpdate, LedgerCreate, RegisterIn
from app.services import create_customer, create_ledger_entry, customer_balance


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = Session()

    session.add_all([
        Shop(id="shop-a", name="Shop A"),
        Shop(id="shop-b", name="Shop B"),
        User(
            id="user-a",
            name="Owner A",
            phone="01700000001",
            password_hash="test-hash",
        ),
        User(
            id="user-b",
            name="Owner B",
            phone="01700000002",
            password_hash="test-hash",
        ),
    ])
    session.commit()

    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def make_customer(db, shop_id="shop-a", actor_id="user-a", client_id="client-1"):
    customer = create_customer(
        db,
        shop_id,
        actor_id,
        client_id=client_id,
        name="Rahim",
    )
    db.commit()
    return customer


def test_due_and_payment_update_balance_in_paisa(db):
    customer = make_customer(db)

    due, created = create_ledger_entry(
        db,
        "shop-a",
        "user-a",
        operation_id="op-due-1",
        customer_id=customer.id,
        entry_type="DUE",
        amount_minor=500_000,
        business_date="2026-12-04",
    )
    assert created is True
    db.commit()

    payment, created = create_ledger_entry(
        db,
        "shop-a",
        "user-a",
        operation_id="op-payment-1",
        customer_id=customer.id,
        entry_type="PAYMENT",
        amount_minor=100_000,
        business_date="2026-12-04",
    )
    assert created is True
    db.commit()

    assert due.effect_minor == 500_000
    assert payment.effect_minor == -100_000
    assert customer_balance(db, "shop-a", customer.id) == 400_000


def test_same_operation_id_and_same_payload_is_idempotent(db):
    customer = make_customer(db)

    first, created_first = create_ledger_entry(
        db,
        "shop-a",
        "user-a",
        operation_id="op-idempotent",
        customer_id=customer.id,
        entry_type="DUE",
        amount_minor=25_000,
        business_date="2026-12-04",
        note="Rice",
    )
    db.commit()

    second, created_second = create_ledger_entry(
        db,
        "shop-a",
        "user-a",
        operation_id="op-idempotent",
        customer_id=customer.id,
        entry_type="DUE",
        amount_minor=25_000,
        business_date="2026-12-04",
        note="Rice",
    )

    assert first.id == second.id
    assert created_first is True
    assert created_second is False
    assert customer_balance(db, "shop-a", customer.id) == 25_000


def test_reused_operation_id_with_changed_payload_is_rejected(db):
    customer = make_customer(db)

    create_ledger_entry(
        db,
        "shop-a",
        "user-a",
        operation_id="op-conflict",
        customer_id=customer.id,
        entry_type="DUE",
        amount_minor=25_000,
        business_date="2026-12-04",
    )
    db.commit()

    with pytest.raises(ValueError, match="Operation ID"):
        create_ledger_entry(
            db,
            "shop-a",
            "user-a",
            operation_id="op-conflict",
            customer_id=customer.id,
            entry_type="DUE",
            amount_minor=30_000,
            business_date="2026-12-04",
        )


def test_customer_client_id_is_idempotent_but_not_mutable(db):
    first = make_customer(db, client_id="client-repeat")
    second = create_customer(
        db,
        "shop-a",
        "user-a",
        client_id="client-repeat",
        name="Rahim",
    )
    assert first.id == second.id

    with pytest.raises(ValueError, match="different customer data"):
        create_customer(
            db,
            "shop-a",
            "user-a",
            client_id="client-repeat",
            name="Karim",
        )


def test_customer_cannot_be_used_across_shops(db):
    customer = make_customer(db, shop_id="shop-a", actor_id="user-a")

    with pytest.raises(ValueError, match="not found in this shop"):
        create_ledger_entry(
            db,
            "shop-b",
            "user-b",
            operation_id="cross-tenant-op",
            customer_id=customer.id,
            entry_type="DUE",
            amount_minor=1_000,
            business_date="2026-12-04",
        )


def test_invalid_business_date_is_rejected(db):
    customer = make_customer(db)

    with pytest.raises(ValueError, match="valid YYYY-MM-DD"):
        create_ledger_entry(
            db,
            "shop-a",
            "user-a",
            operation_id="bad-date-op",
            customer_id=customer.id,
            entry_type="DUE",
            amount_minor=1_000,
            business_date="04-12-2026",
        )


def test_registration_and_customer_patch_reject_blank_values():
    data = RegisterIn(
        shop_name="  My Shop  ",
        owner_name="  Owner  ",
        phone="01700-000 001",
        password="long-enough-password",
    )
    assert data.shop_name == "My Shop"
    assert data.owner_name == "Owner"
    assert data.phone == "01700000001"

    with pytest.raises(ValueError):
        RegisterIn(
            shop_name="  ",
            owner_name="Owner",
            phone="01700000001",
            password="long-enough-password",
        )

    with pytest.raises(ValueError):
        CustomerUpdate(name="   ")


def test_ledger_schema_requires_valid_calendar_date():
    with pytest.raises(ValueError):
        LedgerCreate(
            operation_id="op-1",
            customer_id="customer-1",
            entry_type="DUE",
            amount_minor=1_000,
            business_date="2026-02-30",
        )
