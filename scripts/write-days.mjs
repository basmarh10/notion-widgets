// Écrit les fichiers publics de data/, seulement si leur contenu (hors « updated ») a changé.
import { readFile, writeFile, mkdir } from "node:fs/promises";

export const TASKS_OUT = new URL("../data/tasks.json", import.meta.url);
export const MEAL_OUT = new URL("../data/meal.json", import.meta.url);

async function writeIfChanged(content, out, now) {
  let previous = null;
  try { previous = JSON.parse(await readFile(out, "utf8")); } catch {}
  if (previous) {
    const { updated, ...rest } = previous;
    if (JSON.stringify(rest) === JSON.stringify(content)) return { changed: false };
  }
  await mkdir(new URL("./", out), { recursive: true });
  await writeFile(out, JSON.stringify({ updated: now.toISOString(), ...content }, null, 2) + "\n");
  return { changed: true };
}

// { updated, days } pour le calendrier.
export function writeDays(days, { out = TASKS_OUT, now = new Date() } = {}) {
  return writeIfChanged({ days }, out, now);
}

// { updated, week, recipes, ready } pour meal.html (agrégats seulement).
export function writeMeal({ week, recipes, ready }, { out = MEAL_OUT, now = new Date() } = {}) {
  return writeIfChanged({ week, recipes, ready }, out, now);
}
