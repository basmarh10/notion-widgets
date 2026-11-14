// Grille du mois, semaine commençant le lundi, longueur multiple de 7.
export function monthGrid(year, month0, today = new Date()) {
  const lead = (new Date(year, month0, 1).getDay() + 6) % 7;
  const len = new Date(year, month0 + 1, 0).getDate();
  const prevLen = new Date(year, month0, 0).getDate();
  const isThisMonth = today.getFullYear() === year && today.getMonth() === month0;
  const cells = [];
  for (let i = lead; i > 0; i--) cells.push({ day: prevLen - i + 1, inMonth: false, isToday: false });
  for (let d = 1; d <= len; d++) cells.push({ day: d, inMonth: true, isToday: isThisMonth && today.getDate() === d });
  for (let d = 1; cells.length % 7; d++) cells.push({ day: d, inMonth: false, isToday: false });
  return cells;
}
