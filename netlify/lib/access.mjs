// Control de acceso a la galería: primero la fecha de apertura, después la contraseña.
// Se comprueba aquí, en el servidor, para que nadie pueda saltárselo desde el navegador.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { ConfigError } from './drive.mjs';
import { json } from './http.mjs';

// Año Nuevo 2027 a las 00:00 en Ciudad de México (UTC-6).
const DEFAULT_UNLOCK = '2027-01-01T00:00:00-06:00';
const COOKIE = 'fotodex_access';
const SESSION_SECONDS = 30 * 24 * 60 * 60;

/** Momento de apertura en milisegundos. UNLOCK_AT debe llevar zona horaria (-06:00 o Z). */
export function unlockTime() {
  const raw = (process.env.UNLOCK_AT || DEFAULT_UNLOCK).trim();
  const time = /T.*(Z|[+-]\d{2}:\d{2})$/i.test(raw) ? Date.parse(raw) : NaN;
  if (Number.isNaN(time)) {
    throw new ConfigError('UNLOCK_AT no es válida. Ejemplo: 2027-01-01T00:00:00-06:00');
  }
  return time;
}

export const isLocked = () => Date.now() < unlockTime();

function getPassword() {
  const password = process.env.ACCESS_PASSWORD;
  // Sin contraseña configurada la galería se queda cerrada, nunca abierta por accidente.
  if (!password) throw new ConfigError('Falta la variable ACCESS_PASSWORD');
  return password;
}

// Se comparan hashes: misma longitud siempre y sin pistas por el tiempo de respuesta.
const sha = (text) => createHash('sha256').update(text).digest();
const safeEqual = (a, b) => timingSafeEqual(sha(a), sha(b));

export const passwordMatches = (given) => safeEqual(given, getPassword());

// Contraseña de prueba: entra aunque la fecha de apertura no haya llegado.
// Su sesión se firma con ella misma, así que funciona aunque falte ACCESS_PASSWORD.
const TEST_PASSWORD = 'checktestonline.1';
export const isTestPassword = (given) => safeEqual(given, TEST_PASSWORD);

// La firma depende de la contraseña: si la cambias, todas las sesiones anteriores caducan.
const sign = (mode, expires) =>
  createHmac('sha256', mode === 'test' ? TEST_PASSWORD : getPassword())
    .update(`${COOKIE}:${mode}:${expires}`).digest('hex');

/** mode: "full" (contraseña normal) o "test" (contraseña de prueba, ignora la fecha). */
export function sessionCookie(req, mode = 'full') {
  const expires = Date.now() + SESSION_SECONDS * 1000;
  // En local (http://localhost) Safari no guarda cookies "Secure".
  const secure = new URL(req.url).hostname === 'localhost' ? '' : '; Secure';
  return `${COOKIE}=${mode}.${expires}.${sign(mode, expires)}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; SameSite=Lax${secure}`;
}

/** Tipo de sesión válida de esta visita ("full" o "test"), o null si no tiene. */
export function readSession(req) {
  const cookies = (req.headers.get('cookie') || '').split(';').map((c) => c.trim());
  const value = cookies.find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [, mode, expires, signature] = /^(full|test)\.(\d+)\.([0-9a-f]{64})$/.exec(value || '') || [];
  if (!mode || Number(expires) <= Date.now()) return null;
  return safeEqual(signature, sign(mode, expires)) ? mode : null;
}

/** Estado de la galería para esta visita: "locked", "password" u "open". */
export function accessState(req) {
  const mode = readSession(req);
  if (mode === 'test') return 'open';
  if (isLocked()) return 'locked';
  return mode ? 'open' : 'password';
}

/** Respuesta de rechazo si la galería sigue cerrada para esta visita, o null si puede pasar. */
export function denyAccess(req) {
  const headers = { 'Cache-Control': 'no-store' };
  const state = accessState(req);
  if (state === 'locked') return json({ error: 'locked', message: 'Todavía no abre' }, 403, headers);
  if (state === 'password') return json({ error: 'auth_required', message: 'Escribe la contraseña para entrar' }, 401, headers);
  return null;
}
