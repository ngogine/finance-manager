from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import date, datetime
from typing import Optional
import models, schemas
from database import engine, get_db

models.Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Users ──────────────────────────────────────────────────────────────────────

@app.get("/users", response_model=list[schemas.UserOut])
def get_users(db: Session = Depends(get_db)):
    result = db.execute(text("SELECT user_id, name, email FROM users"))
    return [dict(row._mapping) for row in result]

@app.post("/users", response_model=schemas.UserOut)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    existing = db.execute(
        text("SELECT user_id FROM users WHERE email = :email"),
        {"email": user.email}
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    result = db.execute(
        text("INSERT INTO users (name, email) VALUES (:name, :email)"),
        {"name": user.name, "email": user.email}
    )
    db.commit()
    new_id = result.lastrowid
    row = db.execute(
        text("SELECT user_id, name, email FROM users WHERE user_id = :id"),
        {"id": new_id}
    ).first()
    return dict(row._mapping)


# ── Categories ─────────────────────────────────────────────────────────────────

@app.get("/users/{user_id}/categories", response_model=list[schemas.CategoryOut])
def get_categories(user_id: int, db: Session = Depends(get_db)):
    result = db.execute(
        text("""
            SELECT category_id, name, type, user_id
            FROM categories
            WHERE user_id = :user_id
            ORDER BY type, name
        """),
        {"user_id": user_id}
        # db.execute(text(f"SELECT * FROM categories WHERE user_id = {user_id}"))
    )
    return [dict(row._mapping) for row in result]

@app.post("/categories", response_model=schemas.CategoryOut)
def create_category(category: schemas.CategoryCreate, db: Session = Depends(get_db)):
    result = db.execute(
        text("""
            INSERT INTO categories (name, type, user_id)
            VALUES (:name, :type, :user_id)
        """),
        {"name": category.name, "type": category.type, "user_id": category.user_id}
    )
    db.commit()
    new_id = result.lastrowid
    row = db.execute(
        text("SELECT category_id, name, type, user_id FROM categories WHERE category_id = :id"),
        {"id": new_id}
    ).first()
    return dict(row._mapping)

@app.delete("/categories/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    existing = db.execute(
        text("SELECT category_id FROM categories WHERE category_id = :id"),
        {"id": category_id}
    ).first()
    if not existing:
        raise HTTPException(status_code=404, detail="Category not found")
    db.execute(
        text("DELETE FROM categories WHERE category_id = :id"),
        {"id": category_id}
    )
    db.commit()
    return {"message": "Category deleted"}


# ── Transactions ───────────────────────────────────────────────────────────────

@app.get("/users/{user_id}/transactions", response_model=list[schemas.TransactionOut])
def get_transactions(user_id: int, db: Session = Depends(get_db)):
    result = db.execute(
        text("""
            SELECT
                t.transaction_id,
                t.user_id,
                t.category_id,
                t.amount,
                t.date,
                t.description,
                t.type,
                c.category_id  AS cat_id,
                c.name         AS cat_name,
                c.type         AS cat_type,
                c.user_id      AS cat_user_id
            FROM transactions t
            JOIN categories c ON t.category_id = c.category_id
            WHERE t.user_id = :user_id
            ORDER BY t.date DESC
        """),
        {"user_id": user_id}
    )
    rows = result.fetchall()
    return [
        {
            "transaction_id": r.transaction_id,
            "user_id":        r.user_id,
            "category_id":    r.category_id,
            "amount":         r.amount,
            "date":           r.date,
            "description":    r.description,
            "type":           r.type,
            "category": {
                "category_id": r.cat_id,
                "name":        r.cat_name,
                "type":        r.cat_type,
                "user_id":     r.cat_user_id,
            }
        }
        for r in rows
    ]

@app.post("/transactions", response_model=schemas.TransactionOut)
def create_transaction(transaction: schemas.TransactionCreate, db: Session = Depends(get_db)):
    try:
        result = db.execute(
            text("""
                INSERT INTO transactions (user_id, category_id, amount, date, description, type)
                VALUES (:user_id, :category_id, :amount, :date, :description, :type)
            """),
            {
                "user_id":     transaction.user_id,
                "category_id": transaction.category_id,
                "amount":      transaction.amount,
                "date":        transaction.date,
                "description": transaction.description,
                "type":        transaction.type,
            }
        )
        db.commit()
        new_id = result.lastrowid
        row = db.execute(
            text("""
                SELECT
                    t.transaction_id, t.user_id, t.category_id,
                    t.amount, t.date, t.description, t.type,
                    c.category_id AS cat_id, c.name AS cat_name,
                    c.type AS cat_type, c.user_id AS cat_user_id
                FROM transactions t
                JOIN categories c ON t.category_id = c.category_id
                WHERE t.transaction_id = :id
            """),
            {"id": new_id}
        ).first()
        return {
            "transaction_id": row.transaction_id,
            "user_id":        row.user_id,
            "category_id":    row.category_id,
            "amount":         row.amount,
            "date":           row.date,
            "description":    row.description,
            "type":           row.type,
            "category": {
                "category_id": row.cat_id,
                "name":        row.cat_name,
                "type":        row.cat_type,
                "user_id":     row.cat_user_id,
            }
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))


@app.put("/transactions/{transaction_id}", response_model=schemas.TransactionOut)
def update_transaction(
    transaction_id: int,
    updates: schemas.TransactionUpdate,
    db: Session = Depends(get_db)
):
    try:
        existing = db.execute(
            text("SELECT transaction_id FROM transactions WHERE transaction_id = :id"),
            {"id": transaction_id}
        ).first()
        if not existing:
            raise HTTPException(status_code=404, detail="Transaction not found")

        update_data = updates.model_dump(exclude_unset=True)
        update_data.pop('user_id', None)

        if 'date' in update_data and isinstance(update_data['date'], str):
            update_data['date'] = datetime.strptime(update_data['date'], '%Y-%m-%d').date()

        set_clause = ", ".join(f"{field} = :{field}" for field in update_data.keys())
        update_data["transaction_id"] = transaction_id

        db.execute(
            text(f"UPDATE transactions SET {set_clause} WHERE transaction_id = :transaction_id"),
            update_data
        )
        db.commit()

        row = db.execute(
            text("""
                SELECT
                    t.transaction_id, t.user_id, t.category_id,
                    t.amount, t.date, t.description, t.type,
                    c.category_id AS cat_id, c.name AS cat_name,
                    c.type AS cat_type, c.user_id AS cat_user_id
                FROM transactions t
                JOIN categories c ON t.category_id = c.category_id
                WHERE t.transaction_id = :id
            """),
            {"id": transaction_id}
        ).first()
        return {
            "transaction_id": row.transaction_id,
            "user_id":        row.user_id,
            "category_id":    row.category_id,
            "amount":         row.amount,
            "date":           row.date,
            "description":    row.description,
            "type":           row.type,
            "category": {
                "category_id": row.cat_id,
                "name":        row.cat_name,
                "type":        row.cat_type,
                "user_id":     row.cat_user_id,
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))


@app.delete("/transactions/{transaction_id}")
def delete_transaction(transaction_id: int, db: Session = Depends(get_db)):
    try:
        existing = db.execute(
            text("SELECT transaction_id FROM transactions WHERE transaction_id = :id"),
            {"id": transaction_id}
        ).first()
        if not existing:
            raise HTTPException(status_code=404, detail="Transaction not found")
        db.execute(
            text("DELETE FROM transactions WHERE transaction_id = :id"),
            {"id": transaction_id}
        )
        db.commit()
        return {"message": "Transaction deleted"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))


# ── Budgets ────────────────────────────────────────────────────────────────────

@app.get("/users/{user_id}/budgets", response_model=list[schemas.BudgetOut])
def get_budgets(user_id: int, db: Session = Depends(get_db)):
    result = db.execute(
        text("""
            SELECT
                b.budget_id, b.user_id, b.category_id,
                b.month, b.amount_limit,
                c.category_id AS cat_id, c.name AS cat_name,
                c.type AS cat_type, c.user_id AS cat_user_id
            FROM budgets b
            JOIN categories c ON b.category_id = c.category_id
            WHERE b.user_id = :user_id
            ORDER BY b.month DESC, c.name
        """),
        {"user_id": user_id}
    )
    rows = result.fetchall()
    return [
        {
            "budget_id":    r.budget_id,
            "user_id":      r.user_id,
            "category_id":  r.category_id,
            "month":        r.month,
            "amount_limit": r.amount_limit,
            "category": {
                "category_id": r.cat_id,
                "name":        r.cat_name,
                "type":        r.cat_type,
                "user_id":     r.cat_user_id,
            }
        }
        for r in rows
    ]

@app.post("/budgets", response_model=schemas.BudgetOut)
def create_budget(budget: schemas.BudgetCreate, db: Session = Depends(get_db)):
    result = db.execute(
        text("""
            INSERT INTO budgets (user_id, category_id, month, amount_limit)
            VALUES (:user_id, :category_id, :month, :amount_limit)
        """),
        {
            "user_id":      budget.user_id,
            "category_id":  budget.category_id,
            "month":        budget.month,
            "amount_limit": budget.amount_limit,
        }
    )
    db.commit()
    new_id = result.lastrowid
    row = db.execute(
        text("""
            SELECT
                b.budget_id, b.user_id, b.category_id,
                b.month, b.amount_limit,
                c.category_id AS cat_id, c.name AS cat_name,
                c.type AS cat_type, c.user_id AS cat_user_id
            FROM budgets b
            JOIN categories c ON b.category_id = c.category_id
            WHERE b.budget_id = :id
        """),
        {"id": new_id}
    ).first()
    return {
        "budget_id":    row.budget_id,
        "user_id":      row.user_id,
        "category_id":  row.category_id,
        "month":        row.month,
        "amount_limit": row.amount_limit,
        "category": {
            "category_id": row.cat_id,
            "name":        row.cat_name,
            "type":        row.cat_type,
            "user_id":     row.cat_user_id,
        }
    }

@app.put("/budgets/{budget_id}", response_model=schemas.BudgetOut)
def update_budget(
    budget_id: int,
    updates: schemas.BudgetUpdate,
    db: Session = Depends(get_db)
):
    existing = db.execute(
        text("SELECT budget_id FROM budgets WHERE budget_id = :id"),
        {"id": budget_id}
    ).first()
    if not existing:
        raise HTTPException(status_code=404, detail="Budget not found")
    db.execute(
        text("UPDATE budgets SET amount_limit = :amount_limit WHERE budget_id = :id"),
        {"amount_limit": updates.amount_limit, "id": budget_id}
    )
    db.commit()
    row = db.execute(
        text("""
            SELECT
                b.budget_id, b.user_id, b.category_id,
                b.month, b.amount_limit,
                c.category_id AS cat_id, c.name AS cat_name,
                c.type AS cat_type, c.user_id AS cat_user_id
            FROM budgets b
            JOIN categories c ON b.category_id = c.category_id
            WHERE b.budget_id = :id
        """),
        {"id": budget_id}
    ).first()
    return {
        "budget_id":    row.budget_id,
        "user_id":      row.user_id,
        "category_id":  row.category_id,
        "month":        row.month,
        "amount_limit": row.amount_limit,
        "category": {
            "category_id": row.cat_id,
            "name":        row.cat_name,
            "type":        row.cat_type,
            "user_id":     row.cat_user_id,
        }
    }

@app.delete("/budgets/{budget_id}")
def delete_budget(budget_id: int, db: Session = Depends(get_db)):
    existing = db.execute(
        text("SELECT budget_id FROM budgets WHERE budget_id = :id"),
        {"id": budget_id}
    ).first()
    if not existing:
        raise HTTPException(status_code=404, detail="Budget not found")
    db.execute(
        text("DELETE FROM budgets WHERE budget_id = :id"),
        {"id": budget_id}
    )
    db.commit()
    return {"message": "Budget deleted"}


# ── Report ─────────────────────────────────────────────────────────────────────

@app.get("/users/{user_id}/report")
def get_report(
    user_id: int,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    category_id: Optional[int] = None,
    type: Optional[str] = None,
    db: Session = Depends(get_db)
):
    # build WHERE clause dynamically based on filters provided
    where_clauses = ["t.user_id = :user_id"]
    params = {"user_id": user_id}

    if start_date:
        where_clauses.append("t.date >= :start_date")
        params["start_date"] = start_date
    if end_date:
        where_clauses.append("t.date <= :end_date")
        params["end_date"] = end_date
    if category_id:
        where_clauses.append("t.category_id = :category_id")
        params["category_id"] = category_id
    if type:
        where_clauses.append("t.type = :type")
        params["type"] = type

    where_sql = " AND ".join(where_clauses)

    # main transactions query with JOIN
    transactions_result = db.execute(
        text(f"""
            SELECT
                t.transaction_id,
                t.date,
                t.description,
                t.amount,
                t.type,
                c.name AS category
            FROM transactions t
            JOIN categories c ON t.category_id = c.category_id
            WHERE {where_sql}
            ORDER BY t.date DESC
        """),
        params
    ).fetchall()

    # aggregation query — totals and averages per category
    summary_result = db.execute(
        text(f"""
            SELECT
                c.name         AS category_name,
                t.type         AS category_type,
                COUNT(*)       AS tx_count,
                SUM(t.amount)  AS total,
                AVG(t.amount)  AS average
            FROM transactions t
            JOIN categories c ON t.category_id = c.category_id
            WHERE {where_sql}
            GROUP BY c.name, t.type
            ORDER BY total DESC
        """),
        params
    ).fetchall()

    # overall summary
    total_income  = sum(r.amount for r in transactions_result if r.type == "income")
    total_expense = sum(r.amount for r in transactions_result if r.type == "expense")

    by_category = {
        r.category_name: {
            "type":    r.category_type,
            "count":   r.tx_count,
            "total":   r.total,
            "average": round(r.average, 2),
        }
        for r in summary_result
    }

    return {
        "transactions": [
            {
                "transaction_id": r.transaction_id,
                "date":           r.date,
                "description":    r.description,
                "amount":         r.amount,
                "type":           r.type,
                "category":       r.category,
            }
            for r in transactions_result
        ],
        "summary": {
            "total_income":       total_income,
            "total_expense":      total_expense,
            "net":                total_income - total_expense,
            "transaction_count":  len(transactions_result),
        },
        "by_category": by_category,
    }