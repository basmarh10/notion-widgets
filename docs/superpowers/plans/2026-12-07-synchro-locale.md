# Synchro locale des tâches — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Alimenter `data/tasks.json` depuis le Mac, sans jeton Notion.
**Architecture:** tâche planifiée Claude → SQL Notion (dates seules) → `scripts/sync-local.mjs` → commit/push de `data/tasks.json`.
**Tech Stack:** Node 22 (ES modules, `node --test`), connecteur Notion MCP, tâches planifiées Claude.
**Spec:** `docs/superpowers/specs/2026-12-07-synchro-locale-design.md`

## Global Constraints
- Sortie publique : uniquement `{ updated, days }`, jamais de titre.
- Le push automatique ne concerne que `data/tasks.json`.
- Pas de force-push.

## Review Focus
- Échéance en datetime (`2026-12-08T09:00:00.000+01:00`) → compte sur `2026-12-08`.
- Entrée vide `[]` → `days = {}` et fichier écrit sans erreur.
- Valeurs nulles ou vides dans la liste → ignorées.
- Stdin qui n'est pas du JSON valide → sortie code 1, fichier inchangé.
- Jours identiques à l'existant → aucun changement (pas de commit inutile).

---

### Task 1: `countDates`
**Files:** Modify `lib/tasks.js`; Test `test/lib.test.js`
**Produces:** `countDates(dates: (string|null)[]) => Record<string, number>`

- [ ] Test `countDates: compte par jour, ignore vide/null, garde la date d'un datetime` :
  `countDates(["2026-12-08","2026-12-08T09:00:00.000+01:00",null,"","2026-12-09"])` → `{ "2026-12-08": 2, "2026-12-09": 1 }` ; `countDates([])` → `{}`.
- [ ] `node --test` → FAIL (countDates non exporté).
- [ ] Implémenter ; `countByDay` réutilise `countDates`.
- [ ] `node --test` → tout vert.

### Task 2: `scripts/sync-local.mjs`
**Files:** Create `scripts/sync-local.mjs`; Modify `scripts/sync-notion.mjs` (exporter `writeDays`); Test `test/lib.test.js`
**Consumes:** `countDates`. **Produces:** `writeDays(days, { out, now }) => { changed }` (partagé avec `sync-notion.mjs`).

- [ ] Tests `writeDays` sur fichier temporaire : écrit si absent (`changed: true`), `changed: false` si jours identiques.
- [ ] FAIL puis implémenter ; `sync-local.mjs` lit un tableau JSON sur stdin, sort en code 1 si invalide.
- [ ] `node --test` vert ; `echo '["2026-12-08"]' | node scripts/sync-local.mjs` sur copie temporaire OK.

### Task 3: Workflow sans cron
**Files:** Modify `.github/workflows/sync-notion.yml` (retirer `schedule`).

### Task 4: Revue, accord, push, tâche planifiée
- [ ] Montrer le diff, attendre l'accord, commit + push.
- [ ] Créer la tâche planifiée `synchro-notion-taches` (cron `0 */3 * * *`), la lancer une fois, vérifier Pages.
