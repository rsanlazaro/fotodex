// GET /api/image?id=<id>&size=thumb|large -> la imagen, servida a través de la función
// (los archivos de Drive son privados; solo la service account puede leerlos).
import { authHeader, fetchMedia, getFile, isInsideGallery } from '../lib/drive.mjs';
import { handleError, json } from '../lib/http.mjs';

const SIZES = { thumb: 480, large: 1600 };
// Netlify corta las respuestas de funciones en ~6 MB: no servimos originales más grandes.
const MAX_BYTES = 5.5 * 1024 * 1024;

export default async (req) => {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    const px = SIZES[url.searchParams.get('size')] || SIZES.thumb;
    if (!id) return json({ error: 'bad_request', message: 'Falta ?id=' }, 400);
    if (!(await isInsideGallery(id))) return json({ error: 'forbidden', message: 'Fuera de la galería' }, 403);

    const file = await getFile(id, 'id, mimeType, thumbnailLink, size');
    let res;

    // 1) Miniatura redimensionada por Google (rápida y ligera).
    if (file.thumbnailLink) {
      const thumbUrl = file.thumbnailLink.replace(/=s\d+$/, `=s${px}`);
      const r = await fetch(thumbUrl, { headers: await authHeader() });
      if (r.ok) res = r;
    }
    // 2) Si no hay miniatura todavía (foto recién subida), el archivo original.
    if (!res) {
      if (Number(file.size) > MAX_BYTES) {
        return json({ error: 'too_large', message: 'Imagen demasiado grande y sin miniatura todavía' }, 502);
      }
      res = await fetchMedia(id);
    }

    const body = await res.arrayBuffer();
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': res.headers.get('content-type') || file.mimeType || 'image/jpeg',
        // Cache en el navegador y en el CDN de Netlify: cada imagen se pide a Drive una sola vez al día.
        'Cache-Control': 'public, max-age=86400',
        'Netlify-CDN-Cache-Control': 'public, max-age=604800, stale-while-revalidate=86400',
      },
    });
  } catch (err) {
    return handleError(err);
  }
};

export const config = { path: '/api/image' };
