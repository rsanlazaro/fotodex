// POST /api/login { password } -> si es correcta, guarda una cookie firmada durante 30 días.
import { isLocked, isTestPassword, passwordMatches, sessionCookie } from '../lib/access.mjs';
import { handleError, json } from '../lib/http.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  try {
    const body = await req.json().catch(() => null);
    const password = String(body?.password ?? '');
    const headers = { 'Cache-Control': 'no-store' };

    // La contraseña de prueba entra siempre, también antes de la fecha de apertura.
    if (isTestPassword(password)) {
      return json({ state: 'open' }, 200, { ...headers, 'Set-Cookie': sessionCookie(req, 'test') });
    }
    if (isLocked()) return json({ error: 'locked', message: 'Todavía no abre' }, 403, headers);

    if (!passwordMatches(password)) {
      return json({ error: 'bad_password', message: 'Contraseña incorrecta' }, 401);
    }
    return json({ state: 'open' }, 200, { ...headers, 'Set-Cookie': sessionCookie(req) });
  } catch (err) {
    return handleError(err);
  }
};

export const config = {
  path: '/api/login',
  // Máximo 10 intentos por minuto y por IP, para que no se pueda adivinar a la fuerza.
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
