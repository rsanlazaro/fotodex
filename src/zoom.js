import { useEffect, useRef, useState } from 'react';

const MAX = 4;          // zoom máximo
const DOUBLE_TAP = 2.5; // zoom al tocar dos veces
const TAP_MS = 300;     // ms entre toques para contar como doble toque

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Zoom con dos dedos (pellizcar), mover con un dedo cuando hay zoom y doble toque para
 * acercar/restablecer. `areaRef` va en el contenedor (recorta) y `contentRef` en lo que se escala.
 * Se restablece cuando cambia `resetKey` (p. ej. al pasar de foto).
 * Devuelve `zoomed` para poder desactivar el deslizamiento mientras hay zoom.
 */
export function usePinchZoom(resetKey) {
  const areaRef = useRef();
  const contentRef = useRef();
  const t = useRef({ s: 1, x: 0, y: 0 });
  const [zoomed, setZoomed] = useState(false);

  const apply = (next, animate = false) => {
    const area = areaRef.current;
    const el = contentRef.current;
    if (!area || !el) return;
    const w = area.clientWidth;
    const h = area.clientHeight;
    const s = clamp(next.s, 1, MAX);
    // Que la foto siempre cubra el recuadro: sin huecos al mover.
    const x = clamp(next.x, w - w * s, 0);
    const y = clamp(next.y, h - h * s, 0);
    t.current = { s, x, y };
    el.style.transition = animate ? 'transform .2s ease-out' : 'none';
    el.style.transform = s === 1 ? '' : `translate(${x}px, ${y}px) scale(${s})`;
    setZoomed(s > 1);
  };

  useEffect(() => { apply({ s: 1, x: 0, y: 0 }); }, [resetKey]);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return undefined;
    let g = null;     // gesto en curso
    let lastTap = 0;

    const point = (touch) => {
      const r = area.getBoundingClientRect();
      return { x: touch.clientX - r.left, y: touch.clientY - r.top };
    };
    const pinchInfo = (touches) => {
      const a = point(touches[0]);
      const b = point(touches[1]);
      return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    };

    const onStart = (e) => {
      const start = { ...t.current };
      if (e.touches.length === 2) {
        g = { type: 'pinch', start, ...pinchInfo(e.touches) };
      } else if (e.touches.length === 1) {
        g = { type: 'pan', start, p: point(e.touches[0]), moved: false };
      }
    };

    const onMove = (e) => {
      if (!g) return;
      if (g.type === 'pinch' && e.touches.length === 2) {
        e.preventDefault();
        const { d, m } = pinchInfo(e.touches);
        const { start } = g;
        const s = clamp(start.s * (d / g.d), 1, MAX);
        // El punto de la foto que estaba bajo los dedos sigue bajo los dedos.
        const px = (g.m.x - start.x) / start.s;
        const py = (g.m.y - start.y) / start.s;
        apply({ s, x: m.x - px * s, y: m.y - py * s });
      } else if (g.type === 'pan' && e.touches.length === 1) {
        const p = point(e.touches[0]);
        const dx = p.x - g.p.x;
        const dy = p.y - g.p.y;
        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) g.moved = true;
        if (g.start.s > 1) {
          e.preventDefault();
          apply({ ...g.start, x: g.start.x + dx, y: g.start.y + dy });
        }
      }
    };

    const onEnd = (e) => {
      if (!g) return;
      if (g.type === 'pinch') {
        // Al levantar un dedo, el otro sigue moviendo la foto desde donde quedó.
        g = e.touches.length === 1
          ? { type: 'pan', start: { ...t.current }, p: point(e.touches[0]), moved: true }
          : null;
        lastTap = 0;
        return;
      }
      const wasTap = !g.moved;
      const tapAt = g.p;
      g = null;
      if (!wasTap || e.touches.length) return;
      const now = Date.now();
      if (now - lastTap < TAP_MS) {
        lastTap = 0;
        e.preventDefault();
        if (t.current.s > 1) {
          apply({ s: 1, x: 0, y: 0 }, true);
        } else {
          const s = DOUBLE_TAP;
          apply({ s, x: tapAt.x - tapAt.x * s, y: tapAt.y - tapAt.y * s }, true);
        }
      } else {
        lastTap = now;
      }
    };

    const onCancel = () => { g = null; };

    // passive: false para poder evitar el scroll/zoom del navegador durante el gesto.
    area.addEventListener('touchstart', onStart, { passive: true });
    area.addEventListener('touchmove', onMove, { passive: false });
    area.addEventListener('touchend', onEnd, { passive: false });
    area.addEventListener('touchcancel', onCancel);
    return () => {
      area.removeEventListener('touchstart', onStart);
      area.removeEventListener('touchmove', onMove);
      area.removeEventListener('touchend', onEnd);
      area.removeEventListener('touchcancel', onCancel);
    };
  }, []);

  return { areaRef, contentRef, zoomed };
}
