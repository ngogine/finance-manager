from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey, CheckConstraint, UniqueConstraint, Index
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)

    categories = relationship("Category", back_populates="user")
    transactions = relationship("Transaction", back_populates="user")
    budgets = relationship("Budget", back_populates="user")


class Category(Base):
    __tablename__ = "categories"

    category_id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    type = Column(String, nullable=False)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)

    __table_args__ = (
        CheckConstraint("type IN ('income', 'expense')", name="check_category_type"),
        # speeds up category dropdown fetch (GET /users/{user_id}/categories)
        Index("idx_categories_user_id", "user_id"),
    )

    user = relationship("User", back_populates="categories")
    transactions = relationship("Transaction", back_populates="category")
    budgets = relationship("Budget", back_populates="category")


class Transaction(Base):
    __tablename__ = "transactions"

    transaction_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.category_id"), nullable=False)
    amount = Column(Float, nullable=False)
    date = Column(Date, nullable=False)
    description = Column(String)
    type = Column(String, nullable=False)

    __table_args__ = (
        CheckConstraint("type IN ('income', 'expense')", name="check_transaction_type"),
        # speeds up report filtering by date range
        Index("idx_transactions_date", "date"),
        # speeds up fetching all transactions for a user
        Index("idx_transactions_user_id", "user_id"),
        # speeds up filtering by user + type (income/expense report filter)
        Index("idx_transactions_user_type", "user_id", "type"),
    )

    user = relationship("User", back_populates="transactions")
    category = relationship("Category", back_populates="transactions")


class Budget(Base):
    __tablename__ = "budgets"

    budget_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.category_id"), nullable=False)
    month = Column(String, nullable=False)
    amount_limit = Column(Float, nullable=False)

    __table_args__ = (
        UniqueConstraint("user_id", "category_id", "month", name="unique_budget"),
        # speeds up fetching budgets for a user filtered by month
        Index("idx_budgets_user_month", "user_id", "month"),
    )

    user = relationship("User", back_populates="budgets")
    category = relationship("Category", back_populates="budgets")