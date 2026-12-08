# Widget Meal Planner (agrégats) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** publier `meal.html` (GitHub Pages) qui affiche des agrégats du Meal Planner Notion, alimenté par `data/meal.json` via la tâche planifiée locale.

**Architecture:** même modèle que la synchro des tâches : un module pur `lib/meal.js` (validation + agrégats), un script `scripts/sync-meal.mjs` (stdin → `data/meal.json`, écrit seulement si changement), une page statique qui lit le JSON.

**Tech Stack:** Node ≥ 22 (`node --test`), HTML/CSS/JS sans dépendance, Google Fonts (Inter, Fraunces).

**Spec:** consigne de la session du 2026-12-08 (parties B et Synchro).

## Global Constraints

- Repo public : `data/meal.json` ne contient QUE `{updated, week:{start,filled,total:28,byDay[7]}, recipes:{total,reussie,prochaine,aTester}, ready}`.
- Aucun nom, titre, lien, ingrédient dans le repo ni dans un fichier commité.
- Jour courant et fenêtre : Europe/Paris (réutiliser `PARIS_DAY` / `countDates` de `lib/tasks.js`).
- Pas de commit au fil de l'eau ; commit final après accord.

## Review Focus

- Date avec heure (datetime ISO) proche de minuit UTC → compter le jour de Paris (test `summarizeWeek: datetime compté au jour de Paris`).
- Deux entrées pour le même créneau (date + moment) → compter le créneau une fois, rempli si l'une l'est (test `summarizeWeek: doublon de créneau compté une fois`).
- Moment absent ou inconnu → ignoré (test `summarizeWeek: moment absent ignoré`).
- Statut vide ou inconnu → compté dans `total` seulement (test `summarizeRecipes: statut vide`).
- Entrée JSON avec un champ en trop (nom de recette) → refus, rien d'écrit (test `parseMealInput: refuse un champ en trop`).

---

### Task 1: `lib/meal.js`

**Files:** Create `lib/meal.js` ; Modify `lib/tasks.js` (exporter `PARIS_DAY`) ; Test `test/meal.test.js`.

**Interfaces — Produces:**
- `parseMealInput(text: string) -> {meals: {date:string, moment:string|null, filled:boolean}[], recipes: {statut:string|null, ready:boolean}[]}` ; lève une `Error` sur clé ou type inattendu.
- `summarizeWeek(meals, today: Date) -> {start:"AAAA-MM-JJ", filled:number, total:28, byDay:number[7]}` ; `byDay[0]` = aujourd'hui (Paris).
- `summarizeRecipes(recipes) -> {recipes:{total,reussie,prochaine,aTester}, ready:number}`.

- [ ] Tests : ordre des jours, fenêtre de 7 jours (J-1 et J+7 exclus), créneaux vides, comptes par statut, refus d'un champ en trop + Review Focus.
- [ ] `node --test` → échec (module absent).
- [ ] Implémenter.
- [ ] `node --test` → tout vert.

### Task 2: `scripts/sync-meal.mjs` + écriture

**Files:** Create `scripts/sync-meal.mjs` ; Modify `scripts/write-days.mjs` (ajout `writeMeal(summary, {out, now})`) ; Test `test/meal.test.js`.

- Consumes Task 1. `writeMeal` compare le contenu sans `updated` ; renvoie `{changed:boolean}`.
- Entrée invalide : `console.error("Entrée invalide : …")`, `exit(1)`.
- [ ] Test `writeMeal: fichier inchangé ⇒ changed:false`, puis implémenter, puis vert.

### Task 3: `meal.html`

- Carte ≤ 460 px, fond `--card`, bord `--line`, rayon 14 px ; variables `--moka #5b4638`, `--moka-deep #463528`, `--latte #c8b49c`.
- En-tête moka + SVG inline original (bol fumant, herbes, cuillère) ; titre Fraunces italique.
- Blocs : semaine (7 × 4 pastilles + `filled/28` + %), carnet (barre empilée + légende directe), prêt à cuisiner.
- États : absent, zéro, hors ligne ; rechargement 30 min ; `aria-label` sur chaque graphique ; contraste AA.
- [ ] Vérifier à 375 px et desktop dans le navigateur intégré, corriger, revérifier.

### Task 4: synchro planifiée

- Ajouter l'étape meal au SKILL.md de `synchro-notion-taches` (2 requêtes SQL limitées aux colonnes autorisées), commit unique `chore: synchro Notion` de `data/tasks.json` / `data/meal.json`.
