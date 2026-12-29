// GET /api/photos -> todas las fotos de la carpeta de la galería, con su fecha.
// La app las agrupa por año y mes; no hacen falta subcarpetas en Drive.
import { denyAccess } from '../lib/access.mjs';
import { childImages, getFile, getRootId } from '../lib/drive.mjs';
import { handleError, json } from '../lib/http.mjs';

export default async (req) => {
  try {
    const denied = denyAccess(req);
    if (denied) return denied;

    const root = await getFile(getRootId(), 'id, name');
    const files = await childImages(
      [root.id],
      'id, name, description, createdTime, webViewLink, imageMediaMetadata(time)',
    );

    const photos = files.map((f) => {
      const exif = exifToIso(f.imageMediaMetadata?.time);
      return {
        id: f.id,
        name: f.name,
        description: f.description || '',
        // Fecha en que se tomó (EXIF). Si la foto no la trae (capturas, WhatsApp…), fecha de subida.
        date: exif || f.createdTime,
        dateSource: exif ? 'exif' : 'upload',
        driveUrl: f.webViewLink,
      };
    });

    return json({ folder: root.name, photos }, 200, { 'Cache-Control': 'private, max-age=30' });
  } catch (err) {
    return handleError(err);
  }
};

// "2026:07:03 18:22:10" -> "2026-07-03T18:22:10". Descarta fechas vacías o imposibles.
function exifToIso(t) {
  if (!t) return null;
  const m = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(t);
  if (!m || m[1] === '0000' || +m[2] < 1 || +m[2] > 12) return null;
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`;
}

export const config = { path: '/api/photos' };
