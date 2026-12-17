/** Agrupa las fotos por año y mes según su fecha. Años del más reciente al más antiguo; meses en orden. */
export function groupByDate(photos) {
  const years = new Map();
  for (const p of photos) {
    const year = p.date.slice(0, 4);
    const month = Number(p.date.slice(5, 7));
    if (!years.has(year)) years.set(year, new Map());
    const months = years.get(year);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(p);
  }
  return [...years.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([year, months]) => {
      const ms = [...months.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([month, list]) => ({ id: `${year}-${String(month).padStart(2, '0')}`, month, photos: list }));
      return { id: year, year, months: ms, total: ms.reduce((t, m) => t + m.photos.length, 0) };
    });
}
