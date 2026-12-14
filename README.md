# CT Matt Backend

API REST de gestion des magasins, modèles de matelas, variantes, stocks, ventes, caisses, utilisateurs, notifications et statistiques.

## Technologies

- Node.js
- Express.js
- MongoDB avec Mongoose
- JSON Web Tokens (`jsonwebtoken`)
- Jest
- Swagger / OpenAPI

## Prérequis

- Node.js
- npm
- Une instance MongoDB accessible

## Installation

```powershell
npm install
```

Créez un fichier `.env` à la racine du projet :

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/ct_matt
JWT_SECRET=changez-ce-secret
JWT_EXPIRES_IN=1d
```

Variables disponibles :

| Variable | Description | Valeur par défaut |
|---|---|---|
| `PORT` | Port HTTP du serveur | `3000` |
| `MONGO_URI` | URL de connexion MongoDB | Aucune |
| `JWT_SECRET` | Secret utilisé pour signer les jetons JWT | Aucune |
| `JWT_EXPIRES_IN` | Durée de validité du jeton JWT | Aucune |

Ne versionnez jamais le fichier `.env` ni les informations d'identification qu'il contient.

## Démarrage

Démarrage normal :

```powershell
npm start
```

Démarrage avec rechargement automatique :

```powershell
npm run dev
```

Le serveur écoute par défaut sur `http://localhost:3000`.

## Documentation Swagger

Instance déployée :

- [Interface Swagger](https://ct-matt-backend.onrender.com/api-docs)
- [Spécification JSON](https://ct-matt-backend.onrender.com/api-docs.json)

En local, après le démarrage du serveur :

- Interface Swagger : `http://localhost:3000/api-docs`
- Spécification JSON : `http://localhost:3000/api-docs.json`

Les routes protégées utilisent un jeton JWT transmis avec l'en-tête HTTP suivant :

```http
Authorization: Bearer <jeton>
```

## Tests

```powershell
npm test
```

Les tests Jest sont placés dans les dossiers `__tests__` des modules concernés.

## Points d'entrée de l'API

| Module | Préfixe |
|---|---|
| Authentification | `/api/auth` |
| Utilisateurs | `/api/utilisateur` |
| Magasins | `/api/magasin` |
| Modèles de matelas | `/api/modele` |
| Variantes | `/api/variante` |
| Stocks | `/api/stock` |
| Mouvements de stock | `/api/mouvement` |
| Notifications | `/api/notification` |
| Ventes | `/api/vente` |
| Statistiques | `/api/stats` |
| Caisses | `/api/caisse` |

## Structure du projet

```text
ct_matt_backend/
├── config/         Configuration de l'environnement et MongoDB
├── controllers/    Logique métier des routes
├── middlewares/    Authentification, autorisations et traitements intermédiaires
├── models/         Schémas Mongoose
├── routes/         Déclaration des routes Express
├── scripts/        Scripts utilitaires
├── services/       Services applicatifs
├── app.js          Configuration de l'application Express
├── server.js       Connexion à MongoDB et démarrage HTTP
└── swagger.js      Spécification OpenAPI
```
