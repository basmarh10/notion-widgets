const DAYS_EN = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const pad = (n) => String(n).padStart(2, "0");

export function formatClock(date) {
  const h = date.getHours();
  return {
    hh: pad(h % 12 || 12),
    mm: pad(date.getMinutes()),
    ampm: h < 12 ? "AM" : "PM",
    dayEn: DAYS_EN[date.getDay()],
    dateFr: date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  };
}
