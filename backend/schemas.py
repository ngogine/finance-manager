from pydantic import BaseModel
from datetime import date
from typing import Optional

# ── User ──────────────────────────────────────────────
class UserCreate(BaseModel):
    name: str
    email: str

class UserOut(BaseModel):
    user_id: int
    name: str
    email: str

    class Config:
        from_attributes = True


# ── Category ──────────────────────────────────────────
class CategoryCreate(BaseModel):
    name: str
    type: str  # 'income' or 'expense'
    user_id: int

class CategoryOut(BaseModel):
    category_id: int
    name: str
    type: str
    user_id: int

    class Config:
        from_attributes = True


# ── Transaction ───────────────────────────────────────
class TransactionCreate(BaseModel):
    user_id: int
    category_id: int
    amount: float
    date: date
    description: Optional[str] = None
    type: str  # 'income' or 'expense'
class TransactionUpdate(BaseModel):
    category_id: Optional[int] = None
    amount: Optional[float] = None
    date: Optional[str] = None  # change date to str instead of date
    description: Optional[str] = None
    type: Optional[str] = None

class TransactionOut(BaseModel):
    transaction_id: int
    user_id: int
    category_id: int
    amount: float
    date: date
    description: Optional[str]
    type: str
    category: CategoryOut

    class Config:
        from_attributes = True


# ── Budget ────────────────────────────────────────────
class BudgetCreate(BaseModel):
    user_id: int
    category_id: int
    month: str  # 'YYYY-MM'
    amount_limit: float

class BudgetUpdate(BaseModel):
    amount_limit: Optional[float] = None

class BudgetOut(BaseModel):
    budget_id: int
    user_id: int
    category_id: int
    month: str
    amount_limit: float
    category: CategoryOut

    class Config:
        from_attributes = True