// POST /api/describe  { id, description, pin } -> guarda la descripción en el campo
// "description" del archivo de Drive. Protegido con la clave EDIT_PIN.
import { timingSafeEqual } from 'node:crypto';
import { denyAccess } from '../lib/access.mjs';
import { isInsideGallery, updateDescription } from '../lib/drive.mjs';
import { handleError, json } from '../lib/http.mjs';

const MAX = 140;

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  try {
    const denied = denyAccess(req);
    if (denied) return denied;

    const expected = process.env.EDIT_PIN;
    if (!expected) return json({ error: 'edit_disabled', message: 'La edición está desactivada (falta EDIT_PIN)' }, 403);

    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'bad_request', message: 'JSON inválido' }, 400);
    }
    const { id, pin } = body || {};
    const description = String(body?.description ?? '').trim();

    if (!pinMatches(String(pin ?? ''), expected)) return json({ error: 'bad_pin', message: 'Clave incorrecta' }, 401);
    if (!id) return json({ error: 'bad_request', message: 'Falta id' }, 400);
    if (description.length > MAX) return json({ error: 'too_long', message: `Máximo ${MAX} caracteres` }, 400);
    if (!(await isInsideGallery(id))) return json({ error: 'forbidden', message: 'Fuera de la galería' }, 403);

    const saved = await updateDescription(id, description);
    return json({ id: saved.id, description: saved.description || '' });
  } catch (err) {
    return handleError(err);
  }
};

function pinMatches(given, expected) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const config = { path: '/api/describe' };
