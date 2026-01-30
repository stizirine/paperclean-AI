# PaperClean AI (Monorepo)

## ✅ Prérequis

- Node.js 20+ (frontend)
- Python 3.12+ (backend)
- Docker (PostgreSQL + Redis)

## 🚀 Quick start (backend + frontend)

### 1) Démarrer les services Docker

```bash
docker compose up -d db redis
```

### 2) Lancer le backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

Backend sur `http://localhost:8000`

### 3) Lancer le frontend

```bash
cd frontend
npm install
npm start
```

Frontend sur `http://localhost:4200`

## 🧪 Tests unitaires

```bash
cd frontend
npm test
```

## ℹ️ Docs détaillées

- Backend : `backend/README.md`
- Frontend : `frontend/README.md`
