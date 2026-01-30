# Configuration Celery

## Prérequis

### Option 1: Redis via Docker (recommandé)
```bash
docker compose up -d redis
```

### Option 2: Redis local
```bash
# macOS
brew install redis
brew services start redis

# Linux
sudo apt-get install redis-server
sudo systemctl start redis
```

## Démarrage

### 1. Démarrer Redis
**Via Docker (recommandé):**
```bash
docker compose up -d redis
```

**Ou localement:**
```bash
redis-server
```

### 2. Démarrer le worker Celery
```bash
cd backend
source .venv/bin/activate
celery -A app.tasks.document_tasks.celery_app worker --loglevel=info
```

### 3. Démarrer l'API FastAPI (dans un autre terminal)
```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload
```

## Configuration

Les URLs Redis sont configurées dans `.env` :
```text
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0
```

## Test

1. Upload un document via `POST /api/v1/documents/upload`
2. Vérifier le statut via `GET /api/v1/documents/{id}/status` (polling toutes les 3s)
3. Récupérer le rapport via `GET /api/v1/documents/{id}/report` une fois complété

## Monitoring

Pour monitorer les tâches Celery :
```bash
celery -A app.tasks.document_tasks.celery_app flower
```
Puis ouvrir http://localhost:5555
