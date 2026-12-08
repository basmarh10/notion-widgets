import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseMealInput, summarizeWeek, summarizeRecipes } from "../lib/meal.js";
import { writeMeal } from "../scripts/write-days.mjs";

// Mardi 8 décembre 2026, 10 h à Paris.
const TODAY = new Date("2026-12-08T09:00:00Z");
const slot = (date, moment, filled = true) => ({ date, moment, filled });

test("summarizeWeek: byDay commence aujourd'hui (Paris) et suit l'ordre des jours", () => {
  const w = summarizeWeek([slot("2026-12-10", "Dîner"), slot("2026-12-08", "Déjeuner"), slot("2026-12-14", "Goûter")], TODAY);
  assert.equal(w.start, "2026-12-08");
  assert.deepEqual(w.byDay, [1, 0, 1, 0, 0, 0, 1]);
  assert.equal(w.filled, 3);
  assert.equal(w.total, 28);
});

test("summarizeWeek: fenêtre de 7 jours, la veille et J+7 sont exclus", () => {
  const w = summarizeWeek([slot("2026-12-07", "Dîner"), slot("2026-12-15", "Dîner"), slot("2024-12-09", "Dîner")], TODAY);
  assert.equal(w.filled, 0);
  assert.deepEqual(w.byDay, [0, 0, 0, 0, 0, 0, 0]);
});

test("summarizeWeek: les créneaux vides ne comptent pas", () => {
  const w = summarizeWeek([slot("2026-12-08", "Dîner", false), slot("2026-12-08", "Déjeuner", true)], TODAY);
  assert.equal(w.filled, 1);
  assert.equal(w.byDay[0], 1);
});

test("summarizeWeek: tard le soir à Paris, aujourd'hui reste le jour de Paris", () => {
  // 23 h 30 à Paris le 8 = 22 h 30 UTC le 8 ; 00 h 30 à Paris le 9 = 23 h 30 UTC le 8.
  assert.equal(summarizeWeek([], new Date("2026-12-08T23:30:00Z")).start, "2026-12-09");
});

test("summarizeWeek: datetime compté au jour de Paris", () => {
  const w = summarizeWeek([slot("2026-12-08T23:30:00.000Z", "Dîner")], TODAY);
  assert.deepEqual(w.byDay, [0, 1, 0, 0, 0, 0, 0]);
});

test("summarizeWeek: doublon de créneau compté une fois", () => {
  const w = summarizeWeek([slot("2026-12-09", "Dîner", false), slot("2026-12-09", "Dîner", true), slot("2026-12-09", "Dîner", true)], TODAY);
  assert.equal(w.filled, 1);
  assert.equal(w.byDay[1], 1);
});

test("summarizeWeek: moment ou date absents ignorés", () => {
  const w = summarizeWeek([slot("2026-12-09", null), slot(null, "Dîner")], TODAY);
  assert.equal(w.filled, 0);
});

test("summarizeRecipes: compte par statut et recettes prêtes", () => {
  const r = summarizeRecipes([
    { statut: "Réussie", ready: true }, { statut: "Réussie", ready: false },
    { statut: "Prochaine recette", ready: true }, { statut: "À tester", ready: false },
  ]);
  assert.deepEqual(r, { recipes: { total: 4, reussie: 2, prochaine: 1, aTester: 1 }, ready: 2 });
});

test("summarizeRecipes: statut vide compté dans le total seulement", () => {
  assert.deepEqual(summarizeRecipes([{ statut: null, ready: false }]).recipes, { total: 1, reussie: 0, prochaine: 0, aTester: 0 });
});

test("parseMealInput: accepte l'entrée attendue", () => {
  const input = { meals: [slot("2026-12-08", "Dîner", false), slot(null, null, false)], recipes: [{ statut: "À tester", ready: true }, { statut: null, ready: false }] };
  assert.deepEqual(parseMealInput(JSON.stringify(input)), input);
});

test("parseMealInput: refuse un champ en trop (nom de recette)", () => {
  assert.throws(() => parseMealInput(JSON.stringify({ meals: [], recipes: [{ statut: "Réussie", ready: true, nom: "Tajine" }] })), /champ/);
  assert.throws(() => parseMealInput(JSON.stringify({ meals: [{ ...slot("2026-12-08", "Dîner"), recette: "Tajine" }], recipes: [] })), /champ/);
  assert.throws(() => parseMealInput(JSON.stringify({ meals: [], recipes: [], extra: 1 })), /champ/);
});

test("parseMealInput: refuse un mauvais type ou une valeur inconnue", () => {
  const bad = [
    "[]", "null", '{"meals":[]}',
    JSON.stringify({ meals: [slot("2026-12-08", "Dîner", "oui")], recipes: [] }),
    JSON.stringify({ meals: [slot("demain", "Dîner")], recipes: [] }),
    JSON.stringify({ meals: [slot("2026-12-08", "Tajine")], recipes: [] }),
    JSON.stringify({ meals: [], recipes: [{ statut: "Tajine aux pruneaux", ready: true }] }),
    JSON.stringify({ meals: [{ date: "2026-12-08", moment: "Dîner" }], recipes: [] }),
  ];
  for (const text of bad) assert.throws(() => parseMealInput(text), undefined, text);
});

test("writeMeal: écrit si absent, puis fichier inchangé ⇒ changed:false", async () => {
  const dir = await mkdtemp(join(tmpdir(), "meal-"));
  const out = pathToFileURL(join(dir, "meal.json"));
  const summary = { week: { start: "2026-12-08", filled: 1, total: 28, byDay: [1, 0, 0, 0, 0, 0, 0] }, recipes: { total: 1, reussie: 1, prochaine: 0, aTester: 0 }, ready: 0 };
  assert.deepEqual(await writeMeal(summary, { out, now: new Date("2026-12-08T09:00:00Z") }), { changed: true });
  const first = await readFile(out, "utf8");
  assert.deepEqual(JSON.parse(first), { updated: "2026-12-08T09:00:00.000Z", ...summary });
  assert.deepEqual(await writeMeal(structuredClone(summary), { out, now: new Date("2026-12-09T09:00:00Z") }), { changed: false });
  assert.equal(await readFile(out, "utf8"), first);
  assert.deepEqual(await writeMeal({ ...summary, ready: 1 }, { out }), { changed: true });
});

test("writeMeal: fichier illisible réécrit", async () => {
  const dir = await mkdtemp(join(tmpdir(), "meal-"));
  const out = pathToFileURL(join(dir, "meal.json"));
  await writeFile(out, "pas du json");
  const summary = { week: { start: "2026-12-08", filled: 0, total: 28, byDay: [0, 0, 0, 0, 0, 0, 0] }, recipes: { total: 0, reussie: 0, prochaine: 0, aTester: 0 }, ready: 0 };
  assert.deepEqual(await writeMeal(summary, { out }), { changed: true });
});

test("parseMealInput: refuse un statut qui est une clé du prototype", () => {
  for (const statut of ["constructor", "toString", "__proto__"]) {
    assert.throws(() => parseMealInput(JSON.stringify({ meals: [], recipes: [{ statut, ready: false }] })), /statut/);
  }
});

test("parseMealInput: refuse un datetime illisible", () => {
  for (const date of ["2026-12-08T:", "2026-12-08T99:99"]) {
    assert.throws(() => parseMealInput(JSON.stringify({ meals: [slot(date, "Dîner")], recipes: [] })), /date/);
  }
});
