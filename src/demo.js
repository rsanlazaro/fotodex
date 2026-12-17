// Datos de ejemplo para ver la interfaz sin Drive (VITE_DEMO=true).
const PALETTES = [
  ['#9fb8ff', '#5a6fd8', '#3b3a8a'], ['#c9b3ff', '#7a4fc9', '#3d2a78'],
  ['#2a2a6a', '#14123a', '#4a45a0'], ['#b3d0ff', '#4f8ad8', '#6a5ac8'],
  ['#e0c8ff', '#9a5fd0', '#5a4ab0'], ['#8e9be6', '#ecebff', '#c8ccf5'],
];
const DESCS = ['Primer amanecer del año desde la azotea.', '', 'Comida en casa de los abuelos. Hubo tamales.', 'Atardecer en la playa.', ''];
const TREE = { 2026: { 1: 3, 3: 4, 7: 2, 12: 3 }, 2025: { 8: 2, 11: 3 } };

function landscape([sky, hill, ground]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 12" shape-rendering="crispEdges" preserveAspectRatio="none"><rect width="16" height="12" fill="${sky}"/><rect x="11" y="2" width="2" height="2" fill="#e6e1ff"/><rect x="2" y="6" width="4" height="2" fill="${hill}"/><rect x="1" y="7" width="6" height="2" fill="${hill}"/><rect x="7" y="4" width="2" height="2" fill="${hill}"/><rect x="6" y="6" width="4" height="2" fill="${hill}"/><rect x="5" y="7" width="6" height="2" fill="${hill}"/><rect y="9" width="16" height="3" fill="${ground}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function demoPhotos() {
  const out = [];
  let n = 0;
  for (const [year, ms] of Object.entries(TREE)) {
    for (const [m, count] of Object.entries(ms)) {
      for (let k = 0; k < count; k++, n++) {
        const img = landscape(PALETTES[n % PALETTES.length]);
        out.push({
          id: `demo-${n}`,
          name: `IMG_${4100 + n * 3}.jpg`,
          description: DESCS[n % DESCS.length],
          date: `${year}-${String(m).padStart(2, '0')}-${String(3 + k * 7).padStart(2, '0')}T12:00:00`,
          dateSource: n % 5 === 4 ? 'upload' : 'exif',
          thumb: img,
          large: img,
          driveUrl: 'https://drive.google.com/',
        });
      }
    }
  }
  return out;
}
