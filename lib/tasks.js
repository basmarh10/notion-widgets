// Transforme les pages Notion (base Tâches) en nombre de tâches par jour.
// Volontairement : aucun titre ni détail, le site est public.
export function countByDay(pages) {
  return countDates(pages.map((p) => p?.properties?.["Échéance"]?.date?.start));
}

export const PARIS_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" });

// Jour calendaire AAAA-MM-JJ : date seule telle quelle, datetime ramené au jour de Paris (gère UTC « Z »).
export function parisDay(start) {
  return start.length <= 10 ? start : PARIS_DAY.format(new Date(start));
}

// Compte des dates (AAAA-MM-JJ ou datetime ISO) par jour ; ignore les valeurs vides.
export function countDates(dates) {
  const days = {};
  for (const start of dates) {
    if (!start) continue;
    const key = parisDay(start);
    days[key] = (days[key] || 0) + 1;
  }
  // Clés triées : l'ordre d'entrée ne doit pas créer de faux « changement ».
  return Object.fromEntries(Object.entries(days).sort(([a], [b]) => a.localeCompare(b)));
}

// Lit l'entrée de la synchro locale : un tableau JSON de dates ISO (ou null/"").
// Refuse tout le reste, pour ne jamais publier autre chose qu'une date.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T|$)/;
export function parseDates(text) {
  const dates = JSON.parse(text);
  if (!Array.isArray(dates)) throw new Error("tableau attendu");
  for (const d of dates) {
    if (d === null || d === "") continue;
    if (typeof d !== "string" || !ISO_DATE.test(d)) throw new Error("date invalide dans l'entrée");
  }
  return dates;
}

export function dayKey(year, month0, day) {
  return `${year}-${String(month0 + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
