# AI Usage

## Tools Used
- Claude (Anthropic) — used throughout the project via claude.ai

## Tasks AI Assisted With
- Choosing the tech stack (FastAPI, SQLAlchemy, SQLite, React)
- Scaffolding the initial project folder structure
- Writing the initial database models in SQLAlchemy (models.py)
- Writing Pydantic validation schemas (schemas.py)
- Writing the initial FastAPI route handlers in main.py
- Writing the React frontend components (Transactions.js, Report.js, Budgets.js)
- Migrating backend queries from ORM-style to raw SQL using SQLAlchemy's text() function
- Adding explicit transaction blocks with try/except/rollback
- Adding meaningful indexes to support frequently used queries
- Debugging several issues including:
    - A 422 Unprocessable Content error caused by user_id being sent in update payloads
    - A SQLite date type mismatch when updating transactions
    - A CORS error caused by the uvicorn process not restarting properly
    - An empty category dropdown on the Budgets page caused by a failed API call blocking the render

## How I Verified and Modified AI-Generated Output
- Ran every piece of code and tested it manually in the browser before moving on
- Identified and reported bugs back to Claude when things didn't work, and understood
  the fix before applying it
- Made design decisions myself — the schema structure, which features to build,
  and how the app should behave
- Modified the category dropdown behavior to filter by type (income/expense) so
  only relevant categories appear when adding a transaction
- Added the "Add new category" inline form based on my own need during testing
- Verified all SQL queries by checking them against the FastAPI /docs page and
  confirming correct data was returned before and after each operation
- Read and understood every function well enough to explain and demo it to the TA

## Notes
Using AI assistance was explicitly permitted for this project per the CS348 course guidelines.
All code was reviewed, tested, and understood by the student before submission.