import { demoPhotos, demoTree } from './demo.js';

export const DEMO = import.meta.env.VITE_DEMO === 'true';

async function request(url, init) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Error ${res.status}`);
    err.code = data.error;
    throw err;
  }
  return data;
}

export async function getTree() {
  if (DEMO) return demoTree();
  return (await request('/api/tree')).years;
}

export async function getPhotos(folderId) {
  if (DEMO) return demoPhotos(folderId);
  const { photos } = await request(`/api/photos?folder=${encodeURIComponent(folderId)}`);
  return photos.map((p) => ({
    ...p,
    thumb: `/api/image?id=${encodeURIComponent(p.id)}&size=thumb`,
    large: `/api/image?id=${encodeURIComponent(p.id)}&size=large`,
  }));
}

export async function saveDescription(id, description, pin) {
  if (DEMO) return { id, description };
  return request('/api/describe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, description, pin }),
  });
}
