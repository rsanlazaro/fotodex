// Cliente mínimo de Google Drive v3 con service account (sin el paquete googleapis completo).
import { JWT } from 'google-auth-library';

const API = 'https://www.googleapis.com/drive/v3';
const FOLDER = 'application/vnd.google-apps.folder';

let client;

export class ConfigError extends Error {}

export function getRootId() {
  const id = process.env.DRIVE_ROOT_FOLDER_ID;
  if (!id) throw new ConfigError('Falta la variable DRIVE_ROOT_FOLDER_ID');
  return id;
}

function getClient() {
  if (client) return client;
  const email = process.env.GOOGLE_CLIENT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY;
  if (!email || !key) throw new ConfigError('Faltan GOOGLE_CLIENT_EMAIL o GOOGLE_PRIVATE_KEY');
  client = new JWT({
    email,
    // Netlify guarda los saltos de línea como "\n" literales: los restauramos.
    key: key.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/drive'],
  });
  return client;
}

export async function authHeader() {
  const { token } = await getClient().getAccessToken();
  return { Authorization: `Bearer ${token}` };
}

async function driveFetch(path, init = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { ...(await authHeader()), ...(init.headers || {}) },
  });
  if (!res.ok) {
    const text = await res.text();
    const err = new Error(`Drive ${res.status}: ${text.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return res;
}

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

/** Lista todos los archivos que cumplen la consulta (sigue la paginación). */
export async function listAll(q, fields, orderBy = 'name') {
  const out = [];
  let pageToken;
  do {
    const params = new URLSearchParams({
      q,
      fields: `nextPageToken, files(${fields})`,
      pageSize: '1000',
      orderBy,
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    });
    if (pageToken) params.set('pageToken', pageToken);
    const data = await (await driveFetch(`/files?${params}`)).json();
    out.push(...data.files);
    pageToken = data.nextPageToken;
  } while (pageToken);
  return out;
}

/** Subcarpetas directas de varias carpetas a la vez (en bloques para no hacer la URL enorme). */
export async function childFolders(parentIds) {
  return childrenOf(parentIds, `mimeType = '${FOLDER}'`, 'id, name, parents');
}

/** Imágenes directas de varias carpetas a la vez. */
export async function childImages(parentIds, fields) {
  return childrenOf(parentIds, "mimeType contains 'image/'", fields);
}

async function childrenOf(parentIds, filter, fields) {
  const out = [];
  for (let i = 0; i < parentIds.length; i += 40) {
    const chunk = parentIds.slice(i, i + 40);
    const parents = chunk.map((id) => `'${esc(id)}' in parents`).join(' or ');
    out.push(...(await listAll(`(${parents}) and ${filter} and trashed = false`, fields)));
  }
  return out;
}

export async function getFile(id, fields) {
  const params = new URLSearchParams({ fields, supportsAllDrives: 'true' });
  return (await driveFetch(`/files/${encodeURIComponent(id)}?${params}`)).json();
}

export async function updateDescription(id, description) {
  const params = new URLSearchParams({ fields: 'id, description', supportsAllDrives: 'true' });
  const res = await driveFetch(`/files/${encodeURIComponent(id)}?${params}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description }),
  });
  return res.json();
}

export async function fetchMedia(id) {
  return driveFetch(`/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true`);
}

/**
 * Comprueba que un archivo esté exactamente en /Galería/<año>/<mes>/,
 * para que la web no pueda leer ni modificar nada fuera de esa carpeta.
 */
export async function isInsideGallery(fileId) {
  const root = getRootId();
  let id = fileId;
  for (let depth = 0; depth < 3; depth++) {
    const f = await getFile(id, 'id, parents');
    const parent = f.parents?.[0];
    if (!parent) return false;
    if (depth === 2) return parent === root;
    id = parent;
  }
  return false;
}

/** "07-Julio" -> 7. Acepta también "7", "07 Julio", "07_julio". */
export function monthNumber(name) {
  const m = /^(\d{1,2})/.exec(name.trim());
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 12 ? n : null;
}

export const isYear = (name) => /^\d{4}$/.test(name.trim());
