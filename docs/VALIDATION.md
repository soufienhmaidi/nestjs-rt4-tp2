# Vérifications de la refonte — 28 novembre 2026

| Contrôle exécuté localement | Résultat |
|---|---|
| Compilation TypeScript, master | Réussie |
| Tests HTTP, master | 16 scénarios réussis |
| Seed et réouverture de base, master | Réussis |
| Compilation TypeScript, auth | Réussie |
| Tests HTTP, auth | 25 scénarios réussis |
| Seed et réouverture de base, auth | Réussis, rôles admin/user vérifiés |
| Formatage Prettier, auth | Conforme |
| Seed compilé + serveur compilé + Swagger + login admin + lecture des 2 CV seedés | Réussis |

Les tests du seed lancent réellement la commande standalone deux fois dans une base temporaire, puis rouvrent cette base deux fois : 3 comptes, 4 compétences, 2 CV, relations conservées, aucun doublon. Les tests HTTP exécutent de vraies requêtes sur l'application Nest et vérifient les statuts et contenus.

Les scénarios initiaux de la version auth sont conservés : inscription, doublons, absence de hash dans les réponses, élévation de rôle refusée, login, tokens expirés/falsifiés/sans userId, DTO, relations, propriété, droits admin, rôle modifié immédiatement pris en compte, ancien token d'un compte supprimé refusé, CRUD et erreurs.

Deux scénarios ont été ajoutés : le header auth-user seul reçoit 401 sur auth ; le champ userId envoyé par le client à la création d'un CV reçoit 400. Les tests de master vérifient directement que le middleware injecte userId, sans objet user.

La publication GitHub et l'exécution de son workflow doivent être contrôlées après la mise à jour du dépôt. Le fichier présent décrit les vérifications locales et ne les confond pas avec un résultat GitHub Actions.
