# PaperClean AI - Backend API

API backend FastAPI pour la plateforme SaaS d'humanisation de textes IA.

## 🚀 Technologies

- **FastAPI** - Framework web moderne et performant
- **PostgreSQL** - Base de données relationnelle
- **SQLAlchemy** - ORM Python
- **Alembic** - Migrations de base de données
- **JWT** - Authentification par tokens
- **Celery** - Traitement asynchrone des tâches
- **Redis** - Broker pour Celery
- **Ollama** - Modèles LLM locaux
- **LanguageTool** - Moteur de correction grammaticale open-source
- **Pydantic** - Validation de données

## 📋 Prérequis

- Python 3.12+
- PostgreSQL 15+ (via Docker)
- Redis 7+ (via Docker)
- Ollama (pour l'humanisation de texte)
- LanguageTool (téléchargé automatiquement au premier usage, ou utilise l'API publique)

## 🛠️ Installation

## ⚡ Quick start (backend)

Depuis la racine du monorepo :

```bash
docker compose up -d db redis
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

Le backend est disponible sur : `http://localhost:8000`

### 1. Cloner le repository et naviguer vers le backend

```bash
cd backend
```

### 2. Créer un environnement virtuel

```bash
python3 -m venv .venv
source .venv/bin/activate  # Sur macOS/Linux
# ou
.venv\Scripts\activate  # Sur Windows
```

### 3. Installer les dépendances

```bash
pip install -r requirements.txt
```

### 4. Configurer les variables d'environnement

Créer un fichier `.env` à la racine du monorepo avec :

```env
# Database
DATABASE_URL=postgresql+psycopg2://paperclean:paperclean@localhost:5433/paperclean

# JWT
JWT_SECRET_KEY=your-super-secret-access-key-change-in-production
JWT_REFRESH_SECRET_KEY=your-super-secret-refresh-key-change-in-production

# Ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2

# Celery / Redis
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0

# LanguageTool (langue pour la correction grammaticale)
LANGUAGE_TOOL_LANG=fr  # 'fr', 'en-US', 'en-GB', etc.

# Stripe (optionnel)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### 5. Démarrer les services Docker

```bash
# Depuis la racine du monorepo
docker compose up -d db redis
```

### 6. Appliquer les migrations Alembic

```bash
cd backend
source .venv/bin/activate
alembic upgrade head
```

## 🏃 Démarrage

### Démarrer l'API FastAPI

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload
```

L'API sera accessible sur : `http://localhost:8000`

### Démarrer le worker Celery (pour le traitement de documents)

Dans un terminal séparé :

```bash
cd backend
source .venv/bin/activate
celery -A app.tasks.document_tasks.celery_app worker --loglevel=info
```

## 📚 Documentation API

Une fois l'API démarrée, la documentation interactive est disponible :

- **Swagger UI** : http://localhost:8000/docs
- **ReDoc** : http://localhost:8000/redoc

## 🔐 Authentification

L'API utilise JWT (JSON Web Tokens) avec refresh tokens.

### Inscription
```bash
POST /api/v1/auth/register
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

### Connexion
```bash
POST /api/v1/auth/login
{
  "email": "user@example.com",
  "password": "password123"
}
```

Réponse :
```json
{
  "access_token": "eyJ...",
  "refresh_token": "eyJ...",
  "token_type": "bearer"
}
```

### Utiliser le token

Ajouter le header dans les requêtes :
```
Authorization: Bearer <access_token>
```

Ou utiliser une clé API :
```
X-API-Key: pk_live_...
```

## 📡 Endpoints principaux

### Authentification (`/api/v1/auth`)
- `POST /register` - Inscription
- `POST /login` - Connexion
- `POST /refresh-token` - Rafraîchir les tokens

### Humanisation (`/api/v1`)
- `POST /humanize` - Humaniser un texte
- `GET /humanizations` - Liste des humanisations
- `GET /humanizations/{id}` - Détail d'une humanisation
- `POST /humanizations/{id}/favorite` - Basculer favori
- `DELETE /humanizations/{id}` - Supprimer (soft delete)

### Compte (`/api/v1/account`)
- `GET /profile` - Profil utilisateur
- `PUT /profile` - Mettre à jour le profil
- `GET /usage` - Statistiques d'utilisation
- `GET /subscription` - Détails de l'abonnement
- `POST /change-password` - Changer le mot de passe
- `POST /api-keys` - Créer une clé API
- `GET /api-keys` - Lister les clés API
- `DELETE /api-keys/{id}` - Supprimer une clé API

### Documents (`/api/v1/documents`)
- `POST /upload` - Upload un document (PDF, DOCX, TXT, MD)
- `GET /{id}/status` - Statut du traitement
- `GET /{id}/report` - Rapport complet (contenu, scores, issues)

### Analytics (`/api/v1/analytics`)
- `GET /dashboard` - Statistiques du dashboard

### Webhooks (`/api/v1/webhooks`)
- `POST /stripe` - Webhook Stripe pour les abonnements

## 🗄️ Migrations Alembic

### Créer une nouvelle migration

```bash
alembic revision --autogenerate -m "Description de la migration"
```

### Appliquer les migrations

```bash
alembic upgrade head
```

### Revenir en arrière

```bash
alembic downgrade -1  # Une version en arrière
alembic downgrade base  # Toutes les migrations
```

### Voir l'historique

```bash
alembic history
```

### Voir la version actuelle

```bash
alembic current
```

Voir [README_MIGRATIONS.md](./README_MIGRATIONS.md) pour plus de détails.

## 🧪 Tests

### Health Check

```bash
curl http://localhost:8000/health
```

Réponse attendue :
```json
{
  "status": "ok",
  "database": "connected",
  "ollama": "connected"
}
```

## 🔒 Sécurité

- **Rate Limiting** : Protection contre les abus
  - `/register` : 5/minute
  - `/login` : 10/minute
  - `/humanize` : 60/minute

- **CORS** : Configuré pour le frontend Angular (localhost:4200)

- **Validation** : Tous les inputs sont validés avec Pydantic

- **Hashing** : Mots de passe hashés avec bcrypt

## 📁 Structure du projet

```
backend/
├── app/
│   ├── api/
│   │   ├── routes/          # Routes API
│   │   ├── schemas/         # Schémas Pydantic
│   │   └── dependencies/    # Dépendances FastAPI (auth, etc.)
│   ├── database/
│   │   ├── base.py          # Base SQLAlchemy
│   │   └── session.py       # Session DB
│   ├── models/              # Modèles SQLAlchemy
│   ├── services/             # Logique métier
│   ├── tasks/               # Tâches Celery
│   ├── utils/               # Utilitaires (security, settings, quota)
│   └── main.py              # Point d'entrée FastAPI
├── alembic/                 # Migrations Alembic
├── requirements.txt         # Dépendances Python
└── README.md               # Ce fichier
```

## 🔧 Configuration

### Variables d'environnement

Toutes les variables sont définies dans `.env` à la racine du monorepo.

### Settings

Les settings sont chargés depuis `.env` via `app/utils/settings.py` utilisant `pydantic-settings`.

## 📊 Monitoring

### Logs

Les logs sont configurés avec le module `logging` Python. Chaque requête est loggée avec :
- Méthode HTTP
- Chemin
- Code de statut
- Temps de traitement

### Celery Flower (optionnel)

Pour monitorer les tâches Celery :

```bash
pip install flower
celery -A app.tasks.document_tasks.celery_app flower
```

Puis ouvrir http://localhost:5555

## 🐛 Dépannage

### Erreur de connexion à la base de données

1. Vérifier que PostgreSQL est démarré : `docker compose ps`
2. Vérifier l'URL dans `.env` : `DATABASE_URL`
3. Vérifier le port (5433 par défaut)

### Erreur de connexion à Redis

1. Vérifier que Redis est démarré : `docker compose ps`
2. Tester la connexion : `docker compose exec redis redis-cli ping`

### Erreur Ollama

1. Vérifier qu'Ollama est démarré : `ollama serve`
2. Vérifier le modèle : `ollama list`
3. Vérifier l'URL dans `.env` : `OLLAMA_BASE_URL`

### Erreur de migration

Si les tables existent déjà (créées avec `create_all()`), marquer la migration comme appliquée :

```bash
alembic stamp 001
alembic upgrade head
```

## 📝 Notes de développement

### Niveaux de correction

Les textes peuvent être humanisés avec 3 niveaux :
- **grammaire** : Corrections grammaticales et orthographiques
- **style** : Amélioration de la fluidité et clarté
- **academique** : Réécriture complète avec structure logique

### Quotas

Les quotas sont réinitialisés automatiquement le 1er de chaque mois à 00:00 via APScheduler.

### Tâches asynchrones

Les documents sont traités de manière asynchrone avec Celery :
1. Upload → Document créé avec status "processing"
2. Celery extrait le texte
3. Celery analyse le texte (scores, issues)
4. Document mis à jour avec status "completed"

Le frontend doit faire du polling sur `/documents/{id}/status` toutes les 3 secondes.

## 🚀 Déploiement

### Production

1. Changer les secrets JWT dans `.env`
2. Configurer les URLs de production (DB, Redis, Ollama)
3. Désactiver CORS pour les origines de production
4. Utiliser un serveur WSGI (ex: Gunicorn) :
   ```bash
   gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker
   ```

## 📄 Licence

Propriétaire - PaperClean AI

## 🤝 Contribution

Pour toute question ou problème, ouvrir une issue sur le repository.
