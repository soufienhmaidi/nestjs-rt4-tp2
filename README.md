# TP2 NestJS RT4 — étape `master`

Cette branche représente les pages 3 à 9 de l'énoncé : Todo avec middleware JWT `auth-user`, CRUD CV/Skill/User, relations TypeORM et seed standalone. Elle ne contient **ni AuthModule, ni Passport, ni rôle, ni inscription/login**. La version finale avec authentification se trouve sur `auth`.

## Installation

Node.js 22 ou 24 est nécessaire.

```sh
npm ci
cp .env.example .env
npm run seed:cvs
npm test
npm run test:seed
npm start
```

Choisir dans `.env` un `JWT_SECRET` aléatoire d'au moins 32 caractères et un `SEED_PASSWORD` d'au moins 8 caractères. Sous PowerShell : `Copy-Item .env.example .env`. Swagger : http://localhost:3000/docs.

## Tester le middleware Todo

Le seed crée trois comptes (`admin`, `alice`, `bob`) ; sur cette branche ces noms ne donnent aucun rôle particulier. Obtenir leurs identifiants avec `GET /users`, puis générer un token de démonstration :

```sh
npm run token:todo -- 2
```

Envoyer ce token dans le header `auth-user` aux routes `/todos`. Le middleware vérifie signature, expiration, présence de `userId` et existence du compte. Il écrit explicitement `req['userId']`. Le contrôleur transmet cet identifiant au service pour l'ajout, la modification et la suppression. Seul le propriétaire peut modifier ou supprimer son Todo.

Le CRUD CV est à cette étape sans authentification : `POST /cvs` reçoit les champs du CV, `userId` et `skillIds`. Les routes d'inscription/login n'existent pas. Ne pas déployer cette étape d'apprentissage comme application publique.

## Architecture

Un dossier par ressource (`user/`, `cv/`, `skill/`, `todo/`), un fichier par classe. Chaque module déclare ses repositories avec `TypeOrmModule.forFeature`; les services injectent leurs repositories avec `@InjectRepository`. Les contrôleurs délèguent aux services.

Le seed exécute `NestFactory.createApplicationContext(SeedModule)`, récupère `SeedService` avec `app.get(SeedService)`, puis ce service appelle `UserService`, `SkillService` et `CvService`. Il ne manipule aucun repository ni DataSource directement. Les fixtures sont déterministes ; Falso est facultatif. Les recherches et contraintes d'unicité évitent les doublons lors des relances séquentielles. Une interruption permet de relancer pour compléter les données ; le seed entier n'est pas une transaction atomique.

La base SQLite via sql.js est locale et persistante. Arrêter le serveur avant de lancer le seed : un seul processus écrit à la fois. `synchronize: true` est réservé au TP.

## Vérifications

```sh
npm run format:check
npm run build
npm test
npm run test:seed
```

Les tests vérifient le middleware, l'injection exacte de `userId`, les droits sur les Todo, les CRUD, les DTO, les relations, les erreurs, la persistance et les relances sans doublons. Les imports internes sont relatifs.

## Étapes Git

`auth` est créée à partir de cette étape corrigée de `master`. Ses commits ajoutent successivement la désactivation du middleware, AuthModule et role, l'inscription/login, Passport JWT, la propriété des CV, les rôles et le filtrage de lecture. Aucun commutateur `stage.ts` n'est utilisé. Les anciennes versions sont conservées dans des branches `backup/` avant mise à jour des références principales.
