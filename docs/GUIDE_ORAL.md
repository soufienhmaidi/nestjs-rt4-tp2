# Expliquer la version corrigée

## Présentation courte

« Le TP est organisé par ressource. Sur master, les Todo sont protégés par un middleware qui vérifie le JWT du header auth-user et injecte userId. J'ai ensuite construit auth depuis master avec sept étapes distinctes : suppression de l'enregistrement du middleware, AuthModule et rôle, inscription/login, Passport JWT, propriété des CV, guard de rôles, puis visibilité des CV selon le rôle. Le seed est un contexte Nest standalone qui récupère un service et réutilise les services métier. »

## Où regarder pour répondre

| Question | Fichier et réponse |
|---|---|
| Où est le middleware ? | `todo/middleware/todo-auth.middleware.ts` ; il n'est enregistré que sur master dans TodoModule |
| Où injecte-t-il userId ? | Affectation explicite `(req as TodoRequest)['userId'] = payload.userId` ; les méthodes de TodoController transmettent req.userId |
| Comment auth le remplace ? | JwtAuthGuard appelle Passport, JwtStrategy vérifie le Bearer JWT et charge User ; le guard rend aussi userId disponible |
| Pourquoi User dans le JWT n'est pas suffisant ? | Le token contient userId ; le rechargement en base vérifie que le compte existe et applique son rôle courant |
| Pourquoi pas DataSource.getRepository ? | Chaque module utilise forFeature et chaque service reçoit son Repository par InjectRepository |
| Comment démarre le seed ? | createApplicationContext(SeedModule), app.get(SeedService).run(), app.close() dans finally |
| Pourquoi le seed est sans doublons ? | Chaque service recherche sa clé métier avant création ; contraintes d'unicité en base |
| Que se passe-t-il si le seed s'interrompt ? | La relance complète les données manquantes ; le seed global n'est pas atomique |
| Pourquoi Falso n'est pas utilisé ? | C'est facultatif ; les fixtures déterministes rendent la démonstration et les tests reproductibles |
| Qui choisit le propriétaire d'un CV ? | Le serveur, depuis l'identité authentifiée ; userId est interdit dans le DTO HTTP |
| Un admin peut-il modifier le CV d'un autre ? | Non : il a la lecture globale ; les mutations restent réservées au propriétaire |
| Comment ajouter editor ? | Le rôle est une chaîne et Roles accepte une liste ; pas de modification du guard nécessaire |
| Pourquoi 401 ou 403 ? | 401 = identité non établie ; 403 = compte authentifié sans droit pour cette ressource |

## Démonstration en cinq minutes

1. Comparer master..auth dans Git et montrer les sept étapes.
2. Montrer User/Cv/Skill et leurs relations.
3. Lancer le seed deux fois, montrer que les comptes et CV ne doublent pas.
4. Login Alice : créer et modifier son CV.
5. Login Bob : tentative de lecture ou modification du CV d'Alice → 403.
6. Login admin : lecture de tous les CV et accès à GET users.
7. Montrer npm test, puis deux assertions sur les droits.

## JWT : vérification manuelle demandée page 11

Créer un token de démonstration locale, le coller dans jwt.io, observer userId, iat et exp. Pour vérifier sa signature, utiliser uniquement le secret de démonstration associé à ce token jetable. Le token signé n'est pas chiffré. Décoder permet de lire ; vérifier permet d'établir l'authenticité. Ne pas confondre cette démonstration visuelle avec les tests automatisés qui vérifient déjà signature et expiration côté serveur.

Avant la validation, ouvrir les fichiers indiqués et les expliquer avec ses propres mots. Les tests ne remplacent pas la compréhension du code.
