// Lit la base Notion « Tâches » et écrit data/tasks.json (nombre de tâches par jour).
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { countByDay } from "../lib/tasks.js";

const DEFAULT_DATA_SOURCE_ID = "b2b62e42-157b-4863-b051-e09451d80c11";
const OUT = new URL("../data/tasks.json", import.meta.url);

export async function fetchPages({ token, dataSourceId, fetchImpl = fetch }) {
  const pages = [];
  let cursor;
  do {
    const res = await fetchImpl(`https://api.notion.com/v1/data_sources/${dataSourceId}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": "2025-09-03",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        page_size: 100,
        start_cursor: cursor,
        filter: {
          and: [
            { property: "Échéance", date: { is_not_empty: true } },
            { property: "Status", status: { does_not_equal: "Terminé" } },
            { property: "Status", status: { does_not_equal: "Archivé" } },
          ],
        },
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(`Notion ${res.status} ${body.code || ""}: ${body.message || "erreur"}`);
    }
    const data = await res.json();
    pages.push(...data.results);
    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);
  return pages;
}

export async function sync({ token, dataSourceId, fetchImpl, now = new Date() }) {
  const days = countByDay(await fetchPages({ token, dataSourceId, fetchImpl }));
  let previous = null;
  try { previous = JSON.parse(await readFile(OUT, "utf8")); } catch {}
  if (previous && JSON.stringify(previous.days) === JSON.stringify(days)) return { changed: false, days };
  await mkdir(new URL("./", OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ updated: now.toISOString(), days }, null, 2) + "\n");
  return { changed: true, days };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const token = process.env.NOTION_TOKEN;
  if (!token) { console.error("NOTION_TOKEN manquant"); process.exit(1); }
  const dataSourceId = process.env.NOTION_DATA_SOURCE_ID || DEFAULT_DATA_SOURCE_ID;
  const { changed, days } = await sync({ token, dataSourceId });
  console.log(`${changed ? "data/tasks.json mis à jour" : "aucun changement"} (${Object.keys(days).length} jours avec échéance)`);
}
