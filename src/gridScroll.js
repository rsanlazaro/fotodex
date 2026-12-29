import { useEffect, useLayoutEffect, useState } from 'react';

const ROWS = 2; // filas visibles antes de hacer scroll por dentro

/**
 * Limita la cuadrícula a ROWS filas completas. Devuelve true si hay más tarjetas de
 * las que caben. `deps` = lo que cambia las tarjetas (año, mes, orden...).
 */
export function useGridRows(gridRef, deps) {
  const [overflow, setOverflow] = useState(false);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;
    const fit = () => {
      const cells = [...grid.querySelectorAll(':scope > .cell')];
      const tops = [...new Set(cells.map((c) => c.offsetTop))];
      const last = cells.findLast((c) => c.offsetTop === tops[Math.min(ROWS, tops.length) - 1]);
      if (last) {
        const padBottom = parseFloat(getComputedStyle(grid).paddingBottom) || 0;
        grid.style.setProperty('--rows-h', `${Math.ceil(last.offsetTop + last.offsetHeight + padBottom)}px`);
      } else grid.style.removeProperty('--rows-h');
      setOverflow(grid.scrollHeight > grid.clientHeight + 1);
    };
    fit();
    // La altura de las filas cambia con el ancho de pantalla y al cargar las fuentes.
    const ro = new ResizeObserver(fit);
    ro.observe(grid);
    if (grid.firstElementChild) ro.observe(grid.firstElementChild);
    return () => ro.disconnect();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  return overflow;
}

/** Mantiene visible la tarjeta con el cursor moviendo SOLO el scroll interno. */
export function useCursorInView(gridRef, deps) {
  useEffect(() => {
    const grid = gridRef.current;
    const cell = grid?.querySelector('[data-cursor]')?.closest('.cell');
    if (!grid || !cell || grid.scrollHeight <= grid.clientHeight) return;
    const css = getComputedStyle(grid);
    const top = cell.offsetTop - parseFloat(css.paddingTop);
    const bottom = cell.offsetTop + cell.offsetHeight + parseFloat(css.paddingBottom) - grid.clientHeight;
    if (grid.scrollTop > top) grid.scrollTop = top;
    else if (grid.scrollTop < bottom) grid.scrollTop = bottom;
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}
