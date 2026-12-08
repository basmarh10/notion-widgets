// Synchro locale du Meal Planner (sans jeton) : lit sur stdin {meals, recipes}
// (fourni par la tâche planifiée Claude via le connecteur Notion) et écrit data/meal.json.
// Usage : printf '%s' '{"meals":[{"date":"2026-12-08","moment":"Dîner","filled":true}],"recipes":[{"statut":"Réussie","ready":false}]}' | node scripts/sync-meal.mjs
import { parseMealInput, summarizeWeek, summarizeRecipes } from "../lib/meal.js";
import { writeMeal } from "./write-days.mjs";

let input = "";
for await (const chunk of process.stdin) input += chunk;

let data;
try {
  data = parseMealInput(input);
} catch (e) {
  // Message fixe pour un JSON illisible : celui de JSON.parse recopie un extrait de l'entrée.
  const reason = e instanceof SyntaxError ? "JSON illisible" : e.message;
  console.error(`Entrée invalide : ${reason}. Attendu : {"meals":[{date, moment, filled}], "recipes":[{statut, ready}]}.`);
  process.exit(1);
}

const week = summarizeWeek(data.meals);
const { recipes, ready } = summarizeRecipes(data.recipes);
const { changed } = await writeMeal({ week, recipes, ready });
console.log(`${changed ? "data/meal.json mis à jour" : "aucun changement"} (${week.filled}/${week.total} créneaux, ${recipes.total} recettes)`);
