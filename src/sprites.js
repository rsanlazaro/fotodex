import { POKEDEX } from './pokedex.js';

// Sprites animados de PokéAPI (estilo Black/White). Proyecto personal:
// si algún día se publica, cambiar por sprites originales.
const REPO = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const BASE = `${REPO}versions/generation-v/black-white/animated/`;

// Pokémon sin GIF en la carpeta Black/White.
const OTHER = {
  716: `${REPO}other/showdown/716.gif`, // Xerneas
};

const srcOf = (id) => OTHER[id] ?? `${BASE}${id}.gif`;

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const SNORLAX = srcOf(143);

/** Siempre el mismo Pokémon para la misma foto o carpeta. */
export function spriteFor(key) {
  const i = hash(String(key)) % POKEDEX.length;
  return { src: srcOf(i + 1), name: POKEDEX[i] };
}
