import { useEffect, useRef, useState } from 'react';
import { spriteFor } from '../sprites.js';

/** Pokémon decorativo: se balancea; al hacer clic da un brinco y muestra su nombre. */
export default function Sprite({ seed }) {
  const { src, name } = spriteFor(seed);
  const [hop, setHop] = useState(0);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const poke = () => {
    clearTimeout(timer.current);
    setHop((h) => h + 1);
    timer.current = setTimeout(() => setHop(0), 1000);
  };

  return (
    <>
      <button key={hop} type="button" className={`spr${hop ? ' hop' : ''}`} onClick={poke} aria-label={`Animar a ${name}`}>
        <img src={src} alt="" loading="lazy" />
      </button>
      {hop > 0 && <span className="bub">¡{name}!</span>}
    </>
  );
}
