# Frontend (Angular)

## ✅ Prérequis

- Node.js 20+ (recommandé) et npm

## 🚀 Lancer le frontend

Depuis la racine du monorepo :

```bash
cd frontend
npm install
npm start
```

Le frontend est disponible sur : `http://localhost:4200/`

## 🧪 Tests unitaires (Jest)

```bash
cd frontend
npm test
```

Si tu veux utiliser le runner Angular :

```bash
npm run test:ng
```

## 🏗️ Build de production

```bash
cd frontend
npm run build
```

## ℹ️ Notes

- Le frontend consomme l'API backend sur `http://localhost:8000` par défaut.
