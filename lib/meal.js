// Agrégats du Meal Planner pour le widget public meal.html.
// Volontairement : ni nom, ni titre, ni lien, ni ingrédient. Le site est public.
import { PARIS_DAY, parisDay, countDates } from "./tasks.js";

const MOMENTS = ["Petit-déjeuner", "Déjeuner", "Dîner", "Goûter"];
const STATUTS = { "Réussie": "reussie", "Prochaine recette": "prochaine", "À tester": "aTester" };
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/;
const DAYS = 7;

// Lit l'entrée de la synchro : {meals:[{date, moment, filled}], recipes:[{statut, ready}]}.
// Refuse toute autre clé, tout autre type et toute valeur hors liste, pour ne jamais
// laisser passer un texte libre (nom de recette, ingrédient…).
export function parseMealInput(text) {
  const input = JSON.parse(text);
  if (!isObject(input)) throw new Error("objet attendu");
  onlyKeys(input, ["meals", "recipes"], "entrée");
  if (!Array.isArray(input.meals) || !Array.isArray(input.recipes)) throw new Error("meals et recipes doivent être des tableaux");
  for (const m of input.meals) {
    if (!isObject(m)) throw new Error("repas : objet attendu");
    onlyKeys(m, ["date", "moment", "filled"], "repas");
    if (m.date !== null && (typeof m.date !== "string" || !ISO_DATE.test(m.date) || Number.isNaN(Date.parse(m.date)))) throw new Error("repas : date invalide");
    if (m.moment !== null && !MOMENTS.includes(m.moment)) throw new Error("repas : moment inconnu");
    if (typeof m.filled !== "boolean") throw new Error("repas : filled doit être un booléen");
  }
  for (const r of input.recipes) {
    if (!isObject(r)) throw new Error("recette : objet attendu");
    onlyKeys(r, ["statut", "ready"], "recette");
    if (r.statut !== null && !Object.hasOwn(STATUTS, r.statut)) throw new Error("recette : statut inconnu");
    if (typeof r.ready !== "boolean") throw new Error("recette : ready doit être un booléen");
  }
  return input;
}

// Créneaux remplis sur 7 jours à partir d'aujourd'hui (Paris). Un créneau = date + moment,
// compté une seule fois ; il est rempli si l'une de ses entrées a une recette.
export function summarizeWeek(meals, today = new Date()) {
  const start = PARIS_DAY.format(today);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(start, i));
  const filled = new Set();
  for (const m of meals) {
    if (!m.filled || !m.date || !MOMENTS.includes(m.moment)) continue;
    const day = parisDay(m.date);
    if (days.includes(day)) filled.add(`${day}|${m.moment}`);
  }
  const perDay = countDates([...filled].map((k) => k.slice(0, 10)));
  const byDay = days.map((d) => perDay[d] || 0);
  return { start, filled: filled.size, total: DAYS * MOMENTS.length, byDay };
}

export function summarizeRecipes(recipes) {
  const counts = { total: recipes.length, reussie: 0, prochaine: 0, aTester: 0 };
  let ready = 0;
  for (const r of recipes) {
    if (Object.hasOwn(STATUTS, r.statut ?? "")) counts[STATUTS[r.statut]]++;
    if (r.ready) ready++;
  }
  return { recipes: counts, ready };
}

function addDays(key, n) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function isObject(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
function onlyKeys(obj, allowed, what) {
  const keys = Object.keys(obj);
  const extra = keys.filter((k) => !allowed.includes(k));
  if (extra.length) throw new Error(`${what} : champ non autorisé (${extra.length})`);
  if (keys.length !== allowed.length) throw new Error(`${what} : champ manquant`);
}
