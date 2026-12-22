import { useEffect, useRef, useState } from 'react';

const MIN_DX = 40; // px que hay que deslizar para cambiar de foto

/**
 * Deslizar el dedo a la izquierda = siguiente, a la derecha = anterior.
 * Solo cuenta si el gesto es sobre todo horizontal, así el scroll vertical sigue funcionando.
 * Con `disabled` (p. ej. mientras hay zoom) no cambia de foto.
 * Devuelve los handlers para el elemento y la dirección del último gesto (para la animación).
 */
export function useSwipe(onPrev, onNext, disabled = false) {
  const start = useRef(null);
  const timer = useRef();
  const [dir, setDir] = useState(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (d) => {
    setDir(d);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDir(null), 400);
    (d === 'next' ? onNext : onPrev)();
  };

  const handlers = {
    onTouchStart: (e) => {
      if (disabled || e.touches.length !== 1) { start.current = null; return; }
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY };
    },
    onTouchEnd: (e) => {
      const s = start.current;
      start.current = null;
      if (!s || disabled) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) < MIN_DX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      go(dx < 0 ? 'next' : 'prev');
    },
    onTouchCancel: () => { start.current = null; },
  };
  return { handlers, dir };
}
