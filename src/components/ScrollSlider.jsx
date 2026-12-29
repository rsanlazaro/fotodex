import { useEffect, useRef } from 'react';

const MIN_THUMB = 44; // px, para poder agarrarlo con el dedo

/**
 * Barra de scroll vertical siempre visible (la del sistema se esconde en móviles y Mac).
 * Se arrastra, o se toca la barra para saltar a ese punto.
 */
export default function ScrollSlider({ targetRef, id, label }) {
  const rail = useRef();
  const thumb = useRef();
  const grab = useRef(null); // distancia del puntero al borde superior del control

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return undefined;
    const draw = () => {
      const max = target.scrollHeight - target.clientHeight;
      const track = rail.current.clientHeight;
      const size = Math.min(track, Math.max(MIN_THUMB, (track * target.clientHeight) / target.scrollHeight));
      const done = max > 0 ? target.scrollTop / max : 0;
      thumb.current.style.height = `${size}px`;
      thumb.current.style.transform = `translateY(${done * (track - size)}px)`;
      rail.current.setAttribute('aria-valuenow', Math.round(done * 100));
    };
    draw();
    target.addEventListener('scroll', draw, { passive: true });
    const ro = new ResizeObserver(draw);
    ro.observe(target);
    ro.observe(rail.current);
    // Otra lista de tarjetas puede medir lo mismo por fuera y distinto por dentro.
    const mo = new MutationObserver(draw);
    mo.observe(target, { childList: true });
    return () => { target.removeEventListener('scroll', draw); ro.disconnect(); mo.disconnect(); };
  }, [targetRef]);

  const drag = (y) => {
    const target = targetRef.current;
    const box = rail.current.getBoundingClientRect();
    const room = rail.current.clientHeight - thumb.current.offsetHeight;
    if (!target || room <= 0) return;
    const at = (y - box.top - rail.current.clientTop - grab.current) / room;
    target.scrollTop = at * (target.scrollHeight - target.clientHeight);
  };
  const onDown = (e) => {
    if (e.button) return;
    e.preventDefault();
    const t = thumb.current.getBoundingClientRect();
    const onThumb = e.clientY >= t.top && e.clientY <= t.bottom;
    grab.current = onThumb ? e.clientY - t.top : t.height / 2;
    rail.current.setPointerCapture(e.pointerId);
    if (!onThumb) drag(e.clientY);
  };
  const onMove = (e) => { if (grab.current !== null) drag(e.clientY); };
  const onEnd = () => { grab.current = null; };

  return (
    <div
      ref={rail} className="slider" role="scrollbar" aria-label={label} aria-controls={id}
      aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onEnd} onPointerCancel={onEnd} onLostPointerCapture={onEnd}
    >
      <div ref={thumb} className="slider-thumb" />
    </div>
  );
}
