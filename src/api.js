import { demoPhotos } from './demo.js';

export const DEMO = import.meta.env.VITE_DEMO === 'true';

async function request(url, init) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Error ${res.status}`);
    err.code = data.error;
    // La sesión caducó o cambió la contraseña: Gate.jsx vuelve a pedirla.
    if (data.error === 'locked' || data.error === 'auth_required') window.dispatchEvent(new Event('access:closed'));
    throw err;
  }
  return data;
}

/** Estado de acceso: { state: 'locked' | 'password' | 'open', unlockAt, now }. */
export async function getSession() {
  if (DEMO) return { state: 'open' };
  const session = await request('/api/session', { cache: 'no-store' });
  if (!session.state) throw new Error('El servidor no respondió. En local usa "netlify dev".');
  return session;
}

export async function login(password) {
  return request('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
}

/** Nombre de la carpeta de Drive y todas sus fotos (sin agrupar). */
export async function getPhotos() {
  if (DEMO) return { folder: 'Demo', photos: demoPhotos() };
  const { folder, photos } = await request('/api/photos');
  return { folder, photos: photos.map((p) => ({
    ...p,
    thumb: `/api/image?id=${encodeURIComponent(p.id)}&size=thumb`,
    large: `/api/image?id=${encodeURIComponent(p.id)}&size=large`,
  })) };
}

export async function saveDescription(id, description, pin) {
  if (DEMO) return { id, description };
  return request('/api/describe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, description, pin }),
  });
}
