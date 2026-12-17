// GET /api/tree -> años y meses de /Galería con el número de fotos de cada mes.
import { childFolders, childImages, getRootId, isYear, monthNumber } from '../lib/drive.mjs';
import { handleError, json } from '../lib/http.mjs';

export default async () => {
  try {
    const root = getRootId();
    const years = (await childFolders([root])).filter((f) => isYear(f.name));
    const months = (await childFolders(years.map((y) => y.id)))
      .map((f) => ({ ...f, month: monthNumber(f.name) }))
      .filter((f) => f.month);
    const images = months.length ? await childImages(months.map((m) => m.id), 'id, parents') : [];

    const count = {};
    for (const img of images) for (const p of img.parents || []) count[p] = (count[p] || 0) + 1;

    const tree = years
      .map((y) => {
        const ms = months
          .filter((m) => m.parents?.includes(y.id))
          .map((m) => ({ id: m.id, folder: m.name, month: m.month, count: count[m.id] || 0 }))
          .sort((a, b) => a.month - b.month);
        return { id: y.id, year: y.name.trim(), months: ms, total: ms.reduce((t, m) => t + m.count, 0) };
      })
      .sort((a, b) => b.year.localeCompare(a.year));

    return json({ years: tree }, 200, { 'Cache-Control': 'public, max-age=60' });
  } catch (err) {
    return handleError(err);
  }
};

export const config = { path: '/api/tree' };
