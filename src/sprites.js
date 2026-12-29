import { POKEDEX } from './pokedex.js';

// Sprites animados de PokéAPI (estilo Black/White). Proyecto personal:
// si algún día se publica, cambiar por sprites originales.
// Se cargan desde jsDelivr: raw.githubusercontent.com limita las peticiones (error 429)
// y con muchas tarjetas a la vez los sprites dejaban de cargar.
const PATH = 'PokeAPI/sprites/master/sprites/pokemon/';
const HOSTS = [`https://cdn.jsdelivr.net/gh/${PATH.replace('/master/', '@master/')}`, `https://raw.githubusercontent.com/${PATH}`];
const ANIMATED = 'versions/generation-v/black-white/animated/';

// Pokémon sin GIF en la carpeta Black/White.
const OTHER = {
  716: 'other/showdown/716.gif', // Xerneas
};

/** URLs a probar en orden: GIF en jsDelivr, GIF en GitHub y, si no, la imagen fija. */
const sourcesOf = (id) => {
  const gif = OTHER[id] ?? `${ANIMATED}${id}.gif`;
  return [...HOSTS.map((h) => h + gif), `${HOSTS[0]}${id}.png`];
};

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const SNORLAX = sourcesOf(143);

/** Siempre el mismo Pokémon para la misma foto o carpeta. */
export function spriteFor(key) {
  const i = hash(String(key)) % POKEDEX.length;
  return { sources: sourcesOf(i + 1), name: POKEDEX[i] };
}
