// Transforme les pages Notion (base Tâches) en nombre de tâches par jour.
// Volontairement : aucun titre ni détail, le site est public.
export function countByDay(pages) {
  const days = {};
  for (const p of pages) {
    const start = p?.properties?.["Échéance"]?.date?.start;
    if (!start) continue;
    const key = start.slice(0, 10); // AAAA-MM-JJ
    days[key] = (days[key] || 0) + 1;
  }
  return days;
}

export function dayKey(year, month0, day) {
  return `${year}-${String(month0 + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
