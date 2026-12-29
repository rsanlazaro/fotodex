// Sprites animados de PokéAPI (generación V, Black/White). Proyecto personal:
// si algún día se publica, cambiar por sprites originales.
const BASE =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/';

const POKEMON = [
  [1, 'BULBASAUR'], [4, 'CHARMANDER'], [7, 'SQUIRTLE'], [25, 'PIKACHU'], [39, 'JIGGLYPUFF'],
  [52, 'MEOWTH'], [54, 'PSYDUCK'], [94, 'GENGAR'], [129, 'MAGIKARP'], [133, 'EEVEE'],
  [143, 'SNORLAX'], [150, 'MEWTWO'], [151, 'MEW'], [35, 'CLEFAIRY'], [37, 'VULPIX'],
  [43, 'ODDISH'], [60, 'POLIWAG'], [63, 'ABRA'], [74, 'GEODUDE'], [79, 'SLOWPOKE'],
  [92, 'GASTLY'], [104, 'CUBONE'], [113, 'CHANSEY'], [131, 'LAPRAS'], [132, 'DITTO'],
  [147, 'DRATINI'], [152, 'CHIKORITA'], [155, 'CYNDAQUIL'], [158, 'TOTODILE'], [175, 'TOGEPI'],
  [183, 'MARILL'], [196, 'ESPEON'], [197, 'UMBREON'], [202, 'WOBBUFFET'], [216, 'TEDDIURSA'],
  [258, 'MUDKIP'], [280, 'RALTS'], [300, 'SKITTY'], [393, 'PIPLUP'], [448, 'LUCARIO'],
];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const SNORLAX = `${BASE}143.gif`;

/** Siempre el mismo Pokémon para la misma foto o carpeta. */
export function spriteFor(key) {
  const [id, name] = POKEMON[hash(String(key)) % POKEMON.length];
  return { src: `${BASE}${id}.gif`, name };
}
