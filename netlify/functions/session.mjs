// GET /api/session -> en qué estado está la galería para esta visita:
// "locked" (cuenta atrás), "password" (falta la contraseña) u "open".
import { accessState, unlockTime } from '../lib/access.mjs';
import { handleError, json } from '../lib/http.mjs';

export default async (req) => {
  try {
    const state = accessState(req);
    // "now" permite que la cuenta atrás use el reloj del servidor y no el del visitante.
    return json({ state, unlockAt: unlockTime(), now: Date.now() }, 200, { 'Cache-Control': 'no-store' });
  } catch (err) {
    return handleError(err);
  }
};

export const config = { path: '/api/session' };
