import { ConfigError } from './drive.mjs';

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });

export function handleError(err) {
  if (err instanceof ConfigError) {
    return json({ error: 'not_configured', message: err.message }, 503);
  }
  console.error(err);
  if (err.status === 404) return json({ error: 'not_found', message: 'No se encontró en Drive' }, 404);
  if (err.status === 403) {
    return json({ error: 'forbidden', message: 'La service account no tiene acceso. ¿Compartiste la carpeta con ella?' }, 403);
  }
  return json({ error: 'drive_error', message: 'Error al hablar con Google Drive' }, 502);
}
