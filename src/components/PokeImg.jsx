import { useState } from 'react';

/** Imagen con varias URLs: si una falla (404, límite de peticiones…) prueba la siguiente. */
export default function PokeImg({ sources, ...props }) {
  const first = sources[0];
  const [state, setState] = useState({ first, i: 0 });
  // Otro Pokémon: vuelve a empezar por la primera URL.
  const i = state.first === first ? state.i : 0;
  if (i >= sources.length) return null;
  return <img {...props} src={sources[i]} onError={() => setState({ first, i: i + 1 })} />;
}
