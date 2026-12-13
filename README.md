# Butler Housekeeping Management System

A full-stack, AI-powered hotel housekeeping management application designed to streamline room operations, cleaner assignments, guest requests, and booking event processing.

**Live Application:** https://butler-housekeeping.vercel.app  
**Backend API:** https://butler-housekeeping-api-bir3.onrender.com  
**API Documentation:** https://butler-housekeeping-api-bir3.onrender.com/docs

---

## Overview

Butler is a hotel housekeeping management system that provides staff with a centralized dashboard to monitor room statuses, manage cleaning operations, assign cleaners, and process guest requests.

The application integrates Google's Gemini AI to interpret natural-language guest requests and convert clear, actionable instructions into housekeeping tasks. Ambiguous requests are flagged for staff review instead of being processed automatically.

## Features

### 1. Room Management
- Dashboard displaying total rooms, occupied rooms, rooms requiring cleaning, and ready rooms.
- Room status tracking: Occupied, Dirty, and Ready.
- Individual room details and associated housekeeping tasks.
- Responsive interface for desktop and mobile devices.

### 2. Housekeeping Task Management
- Automatic creation of cleaning tasks when a guest checks out.
- Cleaner assignment and task status management.
- Task lifecycle: Pending → In Progress → Completed.
- Automatic transition of eligible rooms from Dirty to Ready after cleaning is completed.

### 3. Arrival-Based Cleaning Priority
- Tracks upcoming guest arrival dates.
- Identifies active cleaning tasks for rooms with arrivals scheduled for the current day.
- Displays priority indicators to help housekeeping staff prepare rooms on time.
- Dynamically calculates priority instead of storing a potentially outdated priority flag.

### 4. AI-Powered Guest Request Processing
- Integrates Google Gemini to interpret natural-language guest messages.
- Extracts actionable housekeeping instructions.
- Converts requests into individual tasks.
- Preserves additional instructions and notes.
- Flags ambiguous requests, room mismatches, and uncertain interpretations for staff review.
- Retains the original guest message when AI processing fails.

### 5. Booking Event Processing
- Processes guest check-in and checkout events.
- Prevents duplicate events using unique event identifiers.
- Rejects stale or out-of-order events.
- Records incoming event information for traceability.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, Axios |
| Backend | Python, FastAPI |
| Database / ORM | PostgreSQL, SQLite, SQLAlchemy |
| Database Migrations | Alembic |
| AI Integration | Google Gemini API |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Database Hosting | Neon PostgreSQL |
| Testing | Pytest, FastAPI TestClient |

---

## System Architecture

```text
                 USER
                  |
                  v
       React + Vite Frontend
              (Vercel)
                  |
             REST API
                  |
                  v
          FastAPI Backend
              (Render)
                  |
        +---------+---------+
        |         |         |
        v         v         v
     Rooms     Tasks    Guest Requests
        |         |         |
        +---------+---------+
                  |
                  v
          SQLAlchemy ORM
                  |
                  v
          PostgreSQL
              (Neon)

        Guest Request Processing
                  |
                  v
             Gemini API
                  |
                  v
       Structured Interpretation
                  |
          +-------+-------+
          |               |
          v               v
      Create Tasks    Staff Review
```

## Project Structure

```text
ButlerHousekeeping/
│
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── migrations/
│   ├── tests/
│   ├── requirements.txt
│   ├── alembic.ini
│   └── seed.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   └── App.jsx
│   ├── public/
│   └── package.json
│
├── render.yaml
└── README.md
```

## Local Setup and Installation

### Prerequisites

- Python 3.12+
- Node.js and npm
- Git
- Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/VERISPIANCAR/ButlerHousekeeping.git
cd ButlerHousekeeping
```

### 2. Configure the backend

```bash
cd backend

python -m venv .venv
```

Activate the virtual environment on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the `backend` directory:

```env
APP_NAME=Butler Housekeeping API
APP_VERSION=1.0.0
APP_ENV=development

DATABASE_URL=sqlite:///./butler.db

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash

FRONTEND_ORIGINS=http://localhost:5173
```

Apply database migrations and seed the database:

```bash
alembic upgrade head
python -m app.seed
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend runs at:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 3. Configure the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` directory:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

---

## Testing

The backend includes automated tests covering core housekeeping operations and application behaviour.

Run the test suite from the backend directory:

```bash
pytest -v
```

The implemented test suite contains **20 passing tests**, covering areas including:

- Health endpoint availability.
- Room checkout and status transitions.
- Automatic cleaning task creation.
- Cleaner assignment and task completion.
- Arrival-based cleaning priority.
- Guest request processing and review handling.
- Duplicate and stale booking event handling.

AI processing is mocked in automated tests where appropriate, avoiding dependence on live Gemini API calls.

---

## Deployment

The application uses a decoupled deployment architecture:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Neon PostgreSQL |
| AI Service | Google Gemini API |

Environment variables are configured separately in the respective hosting platforms. API credentials and database connection strings are not committed to the repository.

### Production Links

- **Application:** https://butler-housekeeping.vercel.app
- **Backend:** https://butler-housekeeping-api-bir3.onrender.com
- **Swagger API Documentation:** https://butler-housekeeping-api-bir3.onrender.com/docs

---

## Design Decisions

- **Separation of concerns:** Frontend, backend, database, and AI processing are maintained as distinct components.
- **Service-oriented backend:** Business logic is separated from API routing and database models.
- **Database migrations:** Alembic manages schema changes without requiring database resets.
- **Event safety:** Duplicate and out-of-order booking events are handled to prevent inconsistent room updates.
- **AI validation:** Structured AI responses are validated before they are used to create housekeeping tasks.
- **Human oversight:** Ambiguous guest requests are routed for staff review rather than automatically interpreted.
- **Dynamic prioritization:** Arrival priority is calculated using current room and task information.

## Future Improvements

- Role-based authentication for housekeeping staff and administrators.
- Real hotel Property Management System (PMS) integrations.
- Real-time notifications for cleaner assignments and urgent requests.
- Staff workload tracking and availability management.
- Audit logs and operational reporting.
- Enhanced monitoring, logging, and production observability.
- Automated integration and end-to-end testing.

---

## Responsible AI Usage

Gemini is used to interpret guest messages and generate structured housekeeping instructions.

The application validates the returned information, checks room associations, and routes unclear requests for human review. The original guest message is retained for traceability.

AI-generated interpretations are treated as inputs to the housekeeping workflow rather than as unquestioned instructions.

---

## Project Status

**Deployed and operational.**

The application has been deployed with a React frontend, FastAPI backend, and Neon PostgreSQL database. Core backend functionality has been tested, and the deployed interface has been verified on desktop and mobile devices.

---

*Built as a hotel housekeeping operations management project.*