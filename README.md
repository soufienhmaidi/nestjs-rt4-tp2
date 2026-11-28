# TP2 NestJS RT4 — version corrigée 2.0

API Todo et gestion de CV, conforme à la progression de l'énoncé TP2 (Aymen Sellaouti, RT4 2026–2027). La version finale est sur **`auth`**. La branche **`master`** contient uniquement l'étape antérieure à AuthModule : middleware Todo `auth-user`, CRUD et seed, sans rôle ni Passport.

## Démarrer

Node.js 22 ou 24 et npm sont nécessaires.

```sh
git clone https://github.com/soufienhmaidi/nestjs-rt4-tp2.git
cd nestjs-rt4-tp2
git switch auth
npm ci
cp .env.example .env
```

Sous PowerShell : `Copy-Item .env.example .env`. Dans `.env`, définir `JWT_SECRET` (au moins 32 caractères aléatoires) et `SEED_PASSWORD` (au moins 8 caractères). Génération d'un secret :

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Puis :

```sh
npm run seed:cvs
npm test
npm run test:seed
npm start
```

Swagger : http://localhost:3000/docs. API : http://localhost:3000. La base de démonstration `tp2-auth.sqlite` est créée automatiquement. Le seed crée `admin`, `alice`, `bob` avec le mot de passe choisi et 2 CV reliés à 4 compétences. Le rôle d'admin est assigné uniquement par le seed, jamais par l'inscription.

Pour tester `master`, utiliser un dossier de travail distinct et sa propre base (`tp2.sqlite`). Arrêter le serveur avant le seed : sql.js doit avoir un seul processus écrivain. Si vous utilisiez déjà la première version, repartir d'une base de démonstration neuve dans un autre fichier ; cette refonte ne fournit pas de migration des anciennes bases.

## Corrections appliquées

| Point | Correction |
|---|---|
| Structure | `auth/`, `user/`, `cv/`, `skill/`, `todo/` ; contrôleur, service, module, entité et DTO dans des fichiers distincts |
| Persistance | Repositories déclarés avec `TypeOrmModule.forFeature` et injectés par `@InjectRepository` ; aucun `DataSource.getRepository` dans `src` |
| Branches | `master` sans AuthModule, rôle, Passport ni login ; 7 étapes de développement distinctes sur `auth` |
| Middleware | Dans `master`, injection explicite de `req['userId']`, utilisé par le TodoController ; middleware non enregistré sur `auth` |
| Seed | `app.get(SeedService)` puis appels à UserService, SkillService et CvService ; aucune manipulation directe des repositories dans le seeder |
| Lisibilité | Code formaté avec Prettier, une classe par fichier et imports internes relatifs |

Le fichier `stage.ts` et les anciens fichiers regroupant plusieurs ressources ont disparu des branches corrigées. Les anciennes versions sont à conserver dans des branches de sauvegarde lors de la publication ; elles ne constituent plus le rendu.

## Progression Git à examiner

Depuis la nouvelle base `master` :

1. Désactiver l'enregistrement du middleware Todo.
2. Ajouter AuthModule et le champ `role` extensible à User.
3. Ajouter inscription et login avec leurs DTO.
4. Intégrer Passport/JWT et protéger les Todo par Bearer.
5. Associer les CV au compte connecté et réserver leurs mutations au propriétaire.
6. Ajouter RolesGuard et protéger les opérations administrateur.
7. Permettre à l'admin de lire tous les CV et au user de lire uniquement les siens.

Un dernier commit rassemble le formatage, les guides et les tests supplémentaires. Les commits intermédiaires servent à examiner la construction ; seules les pointes `master` et `auth` sont les versions à exécuter/valider.

```sh
git log --oneline master..auth
git diff master..auth -- src
```

## Première démonstration avec Swagger

1. `POST /auth/login` : `{"username":"alice","password":"votre SEED_PASSWORD"}`.
2. Copier `access_token` puis le coller dans **Authorize** (sans le préfixe Bearer).
3. `GET /skills` pour identifier les compétences.
4. Créer un CV :

```json
{
  "name": "Exemple",
  "firstname": "Alice",
  "age": 24,
  "cin": "12345678",
  "job": "Ingénieur réseaux",
  "path": "",
  "skillIds": [1, 2]
}
```

Le propriétaire est automatiquement Alice. Le DTO refuse `user`, `userId` et tout champ inconnu. Connecté comme Bob, la lecture directe et les mutations de ce CV renvoient 403. Connecté comme admin, tous les CV sont visibles, mais seul le créateur peut les modifier ou supprimer.

Pour Postman : importer `docs/TP2.postman_collection.json`, adapter la variable `password`, puis exécuter les requêtes dans l'ordre. Le token et l'identifiant du CV créé sont récupérés automatiquement.

## Routes et droits sur auth

| Routes | Droits |
|---|---|
| `POST /auth/register`, `POST /auth/login` | Public ; l'inscription impose le rôle user |
| `GET /cvs`, `GET /cvs/:id` | User : ses CV ; admin : tous les CV |
| `POST /cvs` | Utilisateur connecté, propriétaire injecté |
| `PATCH /cvs/:id`, `DELETE /cvs/:id` | Créateur uniquement, y compris face à un admin tiers |
| `GET /skills`, `GET /skills/:id` | Connecté |
| `POST /skills`, `PATCH /skills/:id`, `DELETE /skills/:id` | Admin |
| `GET /users`, `GET /users/:id`, `PATCH /users/:id`, `DELETE /users/:id` | Admin |
| `GET /todos`, `POST /todos` | Connecté ; liste personnelle et ajout |
| `PATCH /todos/:id`, `DELETE /todos/:id` | Propriétaire uniquement |

Le rôle est une chaîne, pas une enum fermée : un admin peut affecter `editor` via PATCH user ; `@Roles('admin', 'editor')` peut autoriser ce rôle sur une route sans réécrire le guard. Le rôle actuel est lu depuis la base à chaque requête. Le JWT contient `userId`, `iat`, `exp`, expire après une heure et est vérifié avec HS256. Les mots de passe sont hachés avec bcrypt et absents des réponses.

## Seed et architecture

`src/commands/cv.seeder.ts` ouvre un contexte Nest standalone avec `SeedModule`, récupère `SeedService`, l'exécute, puis ferme le contexte dans `finally`. `SeedService` injecte les services des trois ressources ; chaque service gère ses propres repositories. Les fixtures déterministes rendent les tests reproductibles. Falso est une suggestion facultative du support.

Les méthodes `ensureSeedUser`, `ensureSeedSkill` et `ensureSeedCv` conservent les données déjà présentes. Les relances séquentielles ne dupliquent pas les comptes, compétences ou CV et ne réinitialisent pas les mots de passe. Le seed complet n'est pas une transaction atomique : si une erreur interrompt l'exécution, la relance complète les éléments manquants.

Les contrôleurs gèrent les routes et délèguent ; les services portent les règles métier ; les DTO valident les entrées ; les entités définissent `User 1—N Cv`, `Cv N—N Skill`, `User 1—N Todo`. Les erreurs d'unicité et la vérification de propriété sont factorisées dans `common/`.

## Vérifications

```sh
npm run format:check
npm run build
npm test
npm run test:seed
npm run start:prod
```

`master` possède ses tests spécifiques sans login ; `auth` conserve les 23 scénarios de sécurité initiaux et ajoute deux vérifications (désactivation du header historique et refus de userId client). Les tests utilisent une base isolée et des secrets temporaires. Voir `docs/VALIDATION.md`.

## Points à expliquer à l'oral

Lire `docs/GUIDE_ORAL.md`. La phrase « utilisateur non connecté peut seulement voir ses CV » de la page 12 est interprétée comme « utilisateur connecté », conformément à la page 14. Un visiteur reçoit 401.

La colonne `path` est un chemin de fichier ; aucun upload n'était demandé. SQLite et `synchronize: true` sont des choix pour le TP local, pas une configuration de production. La vérification visuelle d'un token dans jwt.io reste une étape de démonstration : utiliser uniquement un token local jetable, jamais un vrai secret/token de production.

## Reprendre un clone de l'ancienne version

Les branches sont reconstruites pour corriger l'historique pédagogique. Le plus simple est de cloner dans un **nouveau dossier**, sans écraser d'éventuels travaux locaux de l'équipe. Pour les prochaines évolutions, chaque membre crée sa branche depuis `auth` et propose une pull request.
