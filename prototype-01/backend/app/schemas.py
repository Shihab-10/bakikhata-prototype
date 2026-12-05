from datetime import date
import re
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class RegisterIn(BaseModel):
    shop_name: str = Field(min_length=2, max_length=160)
    owner_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=8, max_length=24)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("shop_name", "owner_name")
    @classmethod
    def clean_required_names(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Must contain at least two non-space characters")
        return value

    @field_validator("phone")
    @classmethod
    def normalize_phone(cls, value: str) -> str:
        value = re.sub(r"[\s()-]", "", value)
        if not 8 <= len(value) <= 24:
            raise ValueError("Enter a valid phone number")
        return value


class LoginIn(BaseModel):
    phone: str = Field(min_length=8, max_length=24)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("phone")
    @classmethod
    def normalize_phone(cls, value: str) -> str:
        value = re.sub(r"[\s()-]", "", value)
        if not 8 <= len(value) <= 24:
            raise ValueError("Enter a valid phone number")
        return value


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict
    shop: dict


class CustomerCreate(BaseModel):
    client_id: str = Field(min_length=1, max_length=36)
    name: str = Field(min_length=1, max_length=160)
    alias: str | None = Field(default=None, max_length=160)
    phone: str | None = Field(default=None, max_length=24)
    area: str | None = Field(default=None, max_length=120)
    notes: str | None = None

    @field_validator("client_id")
    @classmethod
    def clean_client_id(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Customer client ID is required")
        return value

    @field_validator("name")
    @classmethod
    def clean_customer_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Customer name is required")
        return value


class CustomerUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    alias: str | None = Field(default=None, max_length=160)
    phone: str | None = Field(default=None, max_length=24)
    area: str | None = Field(default=None, max_length=120)
    notes: str | None = None
    is_archived: bool | None = None

    @field_validator("name")
    @classmethod
    def validate_optional_name(cls, value: str | None) -> str | None:
        if value is None:
            raise ValueError("Customer name cannot be null")
        value = value.strip()
        if not value:
            raise ValueError("Customer name cannot be empty")
        return value


class CustomerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    name: str
    alias: str | None
    phone: str | None
    area: str | None
    balance_minor: int = 0
    is_archived: bool = False


class LedgerCreate(BaseModel):
    operation_id: str = Field(min_length=1, max_length=36)
    customer_id: str = Field(min_length=1, max_length=36)
    entry_type: Literal["DUE", "PAYMENT", "ADJUST"]
    amount_minor: int = Field(gt=0, le=2_000_000_000)
    adjustment_effect_minor: int | None = Field(
        default=None,
        ge=-2_000_000_000,
        le=2_000_000_000,
    )
    business_date: str
    note: str | None = None
    source: Literal["MANUAL", "VOICE", "IMPORT"] = "MANUAL"
    device_id: str | None = Field(default=None, max_length=80)

    @field_validator("business_date")
    @classmethod
    def validate_business_date(cls, value: str) -> str:
        try:
            parsed = date.fromisoformat(value)
        except ValueError as exc:
            raise ValueError("Business date must be a valid YYYY-MM-DD date") from exc
        if parsed.isoformat() != value:
            raise ValueError("Business date must use YYYY-MM-DD format")
        return value


class LedgerOut(BaseModel):
    id: str
    customer_id: str
    operation_id: str
    entry_type: str
    amount_minor: int
    effect_minor: int
    business_date: str
    note: str | None
    source: str
    created_at: str
    running_balance_minor: int | None = None


class SyncOperationIn(BaseModel):
    operation_id: str = Field(min_length=1, max_length=36)
    operation_type: Literal["CUSTOMER_CREATE", "LEDGER_CREATE"]
    payload: dict[str, Any]


class SyncPushIn(BaseModel):
    operations: list[SyncOperationIn] = Field(min_length=1, max_length=200)
    device_id: str | None = Field(default=None, max_length=80)


class SyncResult(BaseModel):
    operation_id: str
    status: str
    entity_type: str | None = None
    entity_id: str | None = None
    client_id: str | None = None
    message: str | None = None


class SyncPushOut(BaseModel):
    results: list[SyncResult]
    server_time: str
