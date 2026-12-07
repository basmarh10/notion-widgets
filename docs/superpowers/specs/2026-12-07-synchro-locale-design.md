# Synchro locale des tâches (sans jeton Notion)

## Pourquoi
Créer une connexion d'API Notion est réservé aux propriétaires du workspace
de l'entreprise, et la base « ✅ Tâches » est privée. Le workflow GitHub
(qui exige NOTION_TOKEN) ne peut donc pas lire la base pour l'instant.

## Approches envisagées
1. Partage temporaire de la base avec le créateur d'une connexion existante : garde
   la synchro GitHub, mais expose les titres quelques minutes. Écartée pour le moment.
2. **Retenue : tâche planifiée Claude sur le Mac**, qui lit la base avec l'accès
   Notion de l'utilisatrice via le connecteur MCP. Aucun jeton. Ne tourne que Mac allumé.
3. Demander un accès à un propriétaire : dépend d'un tiers.

## Conception
- Dépôt durable : `~/Desktop/notion-widgets`.
- Tâche planifiée Claude toutes les 3 h : `git pull --ff-only`, puis requête SQL
  qui ne sélectionne **que** `date:Échéance:start` des tâches non Terminé/Archivé,
  puis `node scripts/sync-local.mjs` (dates JSON sur stdin) écrit `data/tasks.json`
  au format existant `{ updated, days: { "AAAA-MM-JJ": n } }`.
- Si `data/tasks.json` a changé : commit de ce seul fichier, message
  « chore: synchro Notion », push sur main. **Exception validée** à la règle
  « montrer avant de pousser », limitée à ce fichier.
- Fonction pure `countDates(dates)` dans `lib/tasks.js`, testée.
- Workflow GitHub : cron retiré, lancement manuel conservé (retour à l'option 1 possible).

## Contraintes
Aucun titre ni donnée perso publiés ; seulement des compteurs par jour.
Jamais de bases d'équipe. Pas de force-push.
