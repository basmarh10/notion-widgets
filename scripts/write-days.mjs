// Écrit { updated, days } dans `out`, seulement si les jours ont changé.
import { readFile, writeFile, mkdir } from "node:fs/promises";

export const TASKS_OUT = new URL("../data/tasks.json", import.meta.url);

export async function writeDays(days, { out = TASKS_OUT, now = new Date() } = {}) {
  let previous = null;
  try { previous = JSON.parse(await readFile(out, "utf8")); } catch {}
  if (previous && JSON.stringify(previous.days) === JSON.stringify(days)) return { changed: false };
  await mkdir(new URL("./", out), { recursive: true });
  await writeFile(out, JSON.stringify({ updated: now.toISOString(), days }, null, 2) + "\n");
  return { changed: true };
}
