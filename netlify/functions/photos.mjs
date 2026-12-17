// GET /api/photos?folder=<id de carpeta de mes> -> fotos con nombre, fecha y descripción.
import { childImages, getFile, getRootId } from '../lib/drive.mjs';
import { handleError, json } from '../lib/http.mjs';

export default async (req) => {
  try {
    const folder = new URL(req.url).searchParams.get('folder');
    if (!folder) return json({ error: 'bad_request', message: 'Falta ?folder=' }, 400);

    // La carpeta debe ser /Galería/<año>/<mes>
    const month = await getFile(folder, 'id, parents');
    const year = month.parents?.[0] ? await getFile(month.parents[0], 'id, parents') : null;
    if (!year?.parents?.includes(getRootId())) {
      return json({ error: 'forbidden', message: 'Esa carpeta no está dentro de la galería' }, 403);
    }

    const files = await childImages(
      [folder],
      'id, name, description, createdTime, modifiedTime, webViewLink, imageMediaMetadata(time, width, height)',
    );

    const photos = files.map((f) => ({
      id: f.id,
      name: f.name,
      description: f.description || '',
      // Fecha de la foto: EXIF si existe ("2026:07:03 18:22:10"), si no, fecha de subida a Drive.
      date: exifToIso(f.imageMediaMetadata?.time) || f.createdTime,
      uploaded: f.createdTime,
      width: f.imageMediaMetadata?.width,
      height: f.imageMediaMetadata?.height,
      driveUrl: f.webViewLink,
    }));

    return json({ photos }, 200, { 'Cache-Control': 'public, max-age=30' });
  } catch (err) {
    return handleError(err);
  }
};

function exifToIso(t) {
  if (!t) return null;
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(t);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}` : null;
}

export const config = { path: '/api/photos' };
