from database import SessionLocal, engine
import models
from datetime import date

models.Base.metadata.create_all(bind=engine)

db = SessionLocal()

# Create a user
user = models.User(name="Neha", email="neha@example.com")
db.add(user)
db.commit()
db.refresh(user)

# Create categories
categories = [
    models.Category(name="Salary",       type="income",  user_id=user.user_id),
    models.Category(name="Freelance",    type="income",  user_id=user.user_id),
    models.Category(name="Rent",         type="expense", user_id=user.user_id),
    models.Category(name="Groceries",    type="expense", user_id=user.user_id),
    models.Category(name="Dining Out",   type="expense", user_id=user.user_id),
    models.Category(name="Transport",    type="expense", user_id=user.user_id),
    models.Category(name="Utilities",    type="expense", user_id=user.user_id),
    models.Category(name="Entertainment",type="expense", user_id=user.user_id),
]
db.add_all(categories)
db.commit()
for c in categories:
    db.refresh(c)

# Create transactions
transactions = [
    models.Transaction(user_id=user.user_id, category_id=categories[0].category_id, amount=3000.00, date=date(2026, 3, 1),  description="March salary",      type="income"),
    models.Transaction(user_id=user.user_id, category_id=categories[1].category_id, amount=500.00,  date=date(2026, 3, 5),  description="Website project",    type="income"),
    models.Transaction(user_id=user.user_id, category_id=categories[2].category_id, amount=900.00,  date=date(2026, 3, 1),  description="March rent",         type="expense"),
    models.Transaction(user_id=user.user_id, category_id=categories[3].category_id, amount=120.00,  date=date(2026, 3, 7),  description="Weekly groceries",   type="expense"),
    models.Transaction(user_id=user.user_id, category_id=categories[4].category_id, amount=45.00,   date=date(2026, 3, 10), description="Dinner with friends", type="expense"),
    models.Transaction(user_id=user.user_id, category_id=categories[5].category_id, amount=30.00,   date=date(2026, 3, 12), description="Uber rides",         type="expense"),
    models.Transaction(user_id=user.user_id, category_id=categories[6].category_id, amount=80.00,   date=date(2026, 3, 15), description="Electric bill",      type="expense"),
    models.Transaction(user_id=user.user_id, category_id=categories[7].category_id, amount=15.00,   date=date(2026, 3, 18), description="Netflix",            type="expense"),
    models.Transaction(user_id=user.user_id, category_id=categories[3].category_id, amount=95.00,   date=date(2026, 3, 20), description="Grocery run",        type="expense"),
    models.Transaction(user_id=user.user_id, category_id=categories[4].category_id, amount=60.00,   date=date(2026, 3, 25), description="Birthday dinner",    type="expense"),
]
db.add_all(transactions)
db.commit()

# Create budgets
budgets = [
    models.Budget(user_id=user.user_id, category_id=categories[2].category_id, month="2026-03", amount_limit=950.00),
    models.Budget(user_id=user.user_id, category_id=categories[3].category_id, month="2026-03", amount_limit=200.00),
    models.Budget(user_id=user.user_id, category_id=categories[4].category_id, month="2026-03", amount_limit=100.00),
    models.Budget(user_id=user.user_id, category_id=categories[5].category_id, month="2026-03", amount_limit=50.00),
    models.Budget(user_id=user.user_id, category_id=categories[6].category_id, month="2026-03", amount_limit=100.00),
    models.Budget(user_id=user.user_id, category_id=categories[7].category_id, month="2026-03", amount_limit=30.00),
]
db.add_all(budgets)
db.commit()

db.close()
print("Database seeded successfully!")