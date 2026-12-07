// Synchro locale (sans jeton) : lit sur stdin un tableau JSON de dates d'échéance
// (fourni par la tâche planifiée Claude via le connecteur Notion) et écrit data/tasks.json.
// Usage : echo '["2026-12-08","2026-12-09T10:00:00.000+01:00"]' | node scripts/sync-local.mjs
import { countDates, parseDates } from "../lib/tasks.js";
import { writeDays } from "./write-days.mjs";

let input = "";
for await (const chunk of process.stdin) input += chunk;

let dates;
try {
  dates = parseDates(input);
} catch (e) {
  console.error(`Entrée invalide : ${e.message}. Attendu : un tableau JSON de dates.`);
  process.exit(1);
}

const days = countDates(dates);
const { changed } = await writeDays(days);
console.log(`${changed ? "data/tasks.json mis à jour" : "aucun changement"} (${Object.keys(days).length} jours avec échéance)`);
