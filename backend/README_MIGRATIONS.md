# Migrations Alembic

## Initialisation (première fois)

Si la base de données est vide, créer les tables avec la migration initiale :

```bash
cd backend
source .venv/bin/activate
alembic upgrade head
```

## Commandes utiles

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

## Note

Le fichier `app/main.py` n'utilise plus `Base.metadata.create_all()` pour laisser Alembic gérer les migrations.
