# Societal Innovation Collaboration Portal

An integrated, full-stack web application connecting **five distinct user roles**—Citizens, Government Reviewers, Universities, Student Innovators, and Industry Partners—through a single FastAPI backend, PostgreSQL-compatible SQLAlchemy ORM, and React + TypeScript frontend.

## Key Features

- **5 Separate Role Portals** with dedicated logins, JWT authentication, strict role-based route protection (`ProtectedRoute`), custom sidebars, and tailored dashboards:
  1. **Student Portal** (`/login/student` → `/student`): browse/apply to projects, create/join/invite teams, live team chat & project updates, milestone tracking, submit proposals & final solutions.
  2. **Public / Society Portal** (`/login/citizen` → `/citizen`): submit societal challenges with photos/videos/documents, live NLP pre-check, visual lifecycle tracking, notifications.
  3. **Industry Portal** (`/login/industry` → `/industry`): organisation & CSR profile, browse university projects, offer mentorship/funding/equipment/technical support, track supported projects.
  4. **University Management Portal** (`/login/university` → `/university`): review incoming challenges with AI match scores, accept/reject challenges, publish projects, assign faculty mentors, approve student teams & industry offers.
  5. **Government Portal** (`/login/government` → `/government`): verify/reject/request info on citizen challenges, assign matched universities, district-wise statistics & Recharts visualizations, university/industry monitoring, social impact funnel.
- **Genuine Local NLP Engine** (`backend/app/ai_engine.py`):
  - Lexicon + keyword-overlap **challenge categorization** with confidence score.
  - `scikit-learn` **TF-IDF + cosine similarity duplicate detection** against live database records.
  - Multi-factor **priority recommendation** with explicit reasoning.
  - **University matching** scoring expertise overlap, district proximity, category track record, and lab capacity.

## Sample Demonstration Accounts

All sample accounts use the password: **`Password@123`**

| Role | Email | Name |
| --- | --- | --- |
| Student Portal | `student@portal.gov.in` | Ananya Krishnan |
| Public / Society Portal | `citizen@portal.gov.in` | Ramesh Venkat |
| Industry Portal | `industry@portal.gov.in` | Vikramaditya Rao |
| University Management | `university@portal.gov.in` | Dr. Senthil Kumar |
| Government Portal | `government@portal.gov.in` | IAS Rajeshwari Iyer |

> Sample records are clearly marked inside the UI. Change `JWT_SECRET_KEY` and demo credentials before any production deployment.

## Database Setup (PostgreSQL or Local SQLite)

- **Local out-of-the-box default:** `backend/.env` is preconfigured with `sqlite:///./societal_portal.db` so the application runs immediately without requiring a local PostgreSQL service.
- **PostgreSQL (recommended for production):**
  1. Start PostgreSQL via Docker:
     ```powershell
     docker compose up -d
     ```
  2. Update `backend/.env` with `DATABASE_URL=postgresql+psycopg2://portal_user:portal_pass@localhost:5432/societal_portal` (see `backend/.env.example`).
  3. Restart the backend; SQLAlchemy automatically creates tables and seeds sample data on startup.

## Running Locally

### 1. Backend (FastAPI — port 8000)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
API docs: http://127.0.0.1:8000/docs

### 2. Frontend (Vite + React + TypeScript — port 5173)
```powershell
cd frontend
npm run dev
```
Open: http://localhost:5173
