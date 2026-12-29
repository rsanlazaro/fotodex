import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEMO, getPhotos } from './api.js';
import { FolderCard, PhotoCard } from './components/Cards.jsx';
import Description from './components/Description.jsx';
import Photo from './components/Photo.jsx';
import ScrollSlider from './components/ScrollSlider.jsx';
import Viewer from './components/Viewer.jsx';
import { formatDate, MONTHS, pad2, pad3 } from './format.js';
import { useCursorInView, useGridRows } from './gridScroll.js';
import { groupByDate } from './library.js';
import { useSwipe } from './swipe.jsx';

export default function App() {
  const [allPhotos, setAllPhotos] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [folderName, setFolderName] = useState('');
  const [yearId, setYearId] = useState(null);
  const [monthId, setMonthId] = useState(null);
  const [sort, setSort] = useState('name');
  const [cur, setCur] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const gridRef = useRef();

  useEffect(() => {
    getPhotos()
      .then(({ folder, photos }) => { setFolderName(folder); setAllPhotos(photos); })
      .catch(setLoadError);
  }, []);

  // Agrupación automática por fecha (EXIF o, si no hay, fecha de subida).
  const tree = useMemo(() => (allPhotos ? groupByDate(allPhotos) : null), [allPhotos]);
  const Y = tree?.find((y) => y.id === yearId);
  const M = Y?.months.find((m) => m.id === monthId);

  // ---------- Lo que muestra la pantalla ----------
  let folders = [];
  let photos = [];
  let summary = '';
  let message = '';
  if (!tree) {
    summary = '...';
  } else if (!Y) {
    folders = tree.map((y) => ({
      id: y.id, tag: 'AÑO', label: y.year, bg: '#b5c3f2',
      sub: `${y.months.length} ${y.months.length === 1 ? 'mes' : 'meses'} · ${y.total} fotos`,
      go: () => { setYearId(y.id); setMonthId(null); setCur(0); },
    }));
    message = tree.length ? '¡Bienvenido! Elige un año.' : 'Aún no hay fotos en la carpeta de Drive.';
    summary = `${tree.length} AÑOS`;
  } else if (!M) {
    folders = Y.months.map((m) => ({
      id: m.id, tag: `MES ${pad2(m.month)}`, label: MONTHS[m.month - 1], bg: '#cdbcf2',
      sub: `${m.photos.length} fotos`,
      go: () => { setMonthId(m.id); setCur(0); },
    }));
    message = `Año ${Y.year}: elige un mes.`;
    summary = `${Y.total} FOTOS`;
  } else {
    message = `${MONTHS[M.month - 1]} ${Y.year}`;
  }

  const rawPhotos = M ? M.photos : null;
  photos = useMemo(() => {
    if (!rawPhotos) return [];
    return rawPhotos
      .slice()
      .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name, 'es', { numeric: true }) : b.date.localeCompare(a.date)))
      .map((p) => ({ ...p, dateLabel: formatDate(p.date) }));
  }, [rawPhotos, sort]);
  if (M) summary = `${photos.length} FOTOS`;

  const list = M ? photos : folders;
  const count = list.length;
  const pos = Math.min(cur, Math.max(0, count - 1));
  const item = list[pos];
  const photo = M ? item : null;

  // ---------- Acciones ----------
  // Columnas reales de la cuadrícula (cambian según el tamaño de pantalla).
  const cols = () => {
    const g = gridRef.current;
    if (!g) return 1;
    return Math.max(1, getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length);
  };
  const move = (d) => {
    if (!count) return;
    setCur(Math.min(count - 1, Math.max(0, pos + d)));
    setEditing(false);
  };
  const back = () => {
    if (open) return setOpen(false);
    if (M) { setMonthId(null); setCur(Math.max(0, Y.months.indexOf(M))); }
    else if (Y) { setYearId(null); setCur(Math.max(0, tree.indexOf(Y))); }
    setEditing(false);
  };
  const action = () => {
    if (open) return setOpen(false);
    if (M) { if (count) setOpen(true); }
    else item?.go();
  };
  const up = () => (open ? setOpen(false) : move(-cols()));
  const down = () => { if (!open) move(cols()); };
  // Deslizar el dedo sobre la foto de la pantalla de datos = foto anterior/siguiente.
  const dataSwipe = useSwipe(() => move(-1), () => move(1));
  const goRoot = () => { setYearId(null); setMonthId(null); setCur(0); setOpen(false); setEditing(false); };
  const goYear = () => { setMonthId(null); setCur(0); setOpen(false); setEditing(false); };

  const onSaved = useCallback((id, description) => {
    setAllPhotos((list) => list.map((p) => (p.id === id ? { ...p, description } : p)));
  }, []);

  // Teclado: flechas = cruceta, Enter/A = abrir, Escape/Retroceso/B = volver.
  const keys = useRef();
  keys.current = { move, up, down, action, back, open };
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select') || e.altKey || e.ctrlKey || e.metaKey) return;
      const k = keys.current;
      const map = {
        ArrowLeft: () => k.move(-1), ArrowRight: () => k.move(1), ArrowUp: k.up, ArrowDown: k.down,
        a: k.action, Escape: k.back, Backspace: k.back, b: k.back,
      };
      if (e.key === 'Enter' && !e.target.closest('button, a')) map.Enter = k.action;
      const fn = map[e.key];
      if (fn) { e.preventDefault(); fn(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Pantalla de 2 filas como máximo; el resto se ve con la barra de scroll.
  const overflow = useGridRows(gridRef, [tree, yearId, monthId, sort]);

  // Al entrar a otro año o mes, o cambiar el orden, la pantalla empieza desde arriba
  // (sin mover la página).
  useEffect(() => { if (gridRef.current) gridRef.current.scrollTop = 0; }, [yearId, monthId, sort]);

  // La página no se mueve al usar la cruceta: solo el scroll interno de la pantalla.
  useCursorInView(gridRef, [pos, yearId, monthId, sort]);

  let aHint, bHint;
  if (open) { aHint = 'cerrar vista'; bHint = 'cerrar vista'; }
  else if (M) { aHint = `ampliar ${photo?.name || ''}`; bHint = `volver a ${Y.year}`; }
  else if (Y) { aHint = `abrir ${item?.label || ''}`; bHint = 'volver al inicio'; }
  else { aHint = `abrir ${item?.label || ''}`; bHint = '(ya estás en el inicio)'; }

  return (
    <div className="page">
      <div className="device">
        <header className="top">
          <div className="lens" aria-hidden="true"><span /></div>
          <div className="leds" aria-hidden="true">
            <span style={{ background: '#ff5a7a' }} /><span style={{ background: '#ffd75e' }} /><span style={{ background: '#5fd38a' }} />
          </div>
          <div className="title">
            <h1>FOTODEX</h1>
            <p>Álbum de entrenador · Google Drive{DEMO ? ' (demo)' : ''}</p>
          </div>
        </header>

        <div className="body">
          <section className="main">
            <div className="bezel">
              <div className="bezel-dots" aria-hidden="true"><span /><span /></div>
              <div className="screen">
                <nav className="crumbs" aria-label="Ruta">
                  <button type="button" className="crumb" onClick={goRoot}>INICIO</button>
                  {Y && (<><span aria-hidden="true">▶</span>
                    {M ? <button type="button" className="crumb" onClick={goYear}>{Y.year}</button>
                      : <span className="crumb current">{Y.year}</span>}</>)}
                  {M && (<><span aria-hidden="true">▶</span><span className="crumb current">{MONTHS[M.month - 1].toUpperCase()}</span></>)}
                </nav>

                {loadError ? (
                  <p className="status error" role="alert">
                    No pude leer la galería: {loadError.message}
                    {loadError.code === 'not_configured' && <><br />Revisa las variables de entorno en Netlify (ver GUIA-GOOGLE-DRIVE.md).</>}
                  </p>
                ) : !tree ? (
                  <p className="status">Cargando<span className="blink">…</span></p>
                ) : (
                  <div className="grid-wrap">
                  <main ref={gridRef} id="rejilla" className={`grid${M ? "" : " folders"}`}>
                    {!M && folders.map((f, i) => (
                      <FolderCard key={f.id} item={f} on={i === pos} onClick={f.go} />
                    ))}
                    {M && photos.map((p, i) => (
                      <PhotoCard key={p.id} photo={p} num={pad3(i + 1)} on={i === pos}
                        onClick={() => { if (i === pos) setOpen(true); else { setCur(i); setEditing(false); } }} />
                    ))}
                    {!M && tree.length === 0 && (
                      <div className="empty">
                        <b>+</b>
                        <span>Sube fotos a la carpeta {folderName} de Drive y se ordenarán solas por año y mes</span>
                      </div>
                    )}
                  </main>
                  {overflow && <ScrollSlider targetRef={gridRef} id="rejilla" label={M ? 'Desplazar fotos' : 'Desplazar carpetas'} />}
                  </div>
                )}
              </div>
            </div>
            <div className="under" aria-hidden="true">
              <span className="dot" />
              <div className="grill"><span /><span /><span /><span /></div>
            </div>
          </section>

          <aside className="side">
            <div className="data" aria-live="polite">
              <div className="data-head"><span>DATOS</span><span>{summary}</span></div>
              {photo ? (
                <>
                  <div className={`data-preview swipe${dataSwipe.dir ? ` slide-${dataSwipe.dir}` : ''}`} {...dataSwipe.handlers}>
                    <Photo src={photo.thumb} />
                  </div>
                  <div className="data-lines">
                    <div className="hl">▶ Nº {pad3(pos + 1)} · {photo.name}</div>
                    <div>Fecha: {photo.dateLabel}{photo.dateSource === 'upload' ? ' (subida, sin EXIF)' : ''}</div>
                  </div>
                  <Description photo={photo} onSaved={onSaved} editing={editing} setEditing={setEditing} />
                </>
              ) : (
                <>
                  <p style={{ margin: 0, fontSize: 24, lineHeight: 1.3 }}>{message}</p>
                  {folderName && <p style={{ margin: 0, fontSize: 22, overflowWrap: 'anywhere' }}>Carpeta de Drive: {folderName}</p>}
                  {item && !M && (
                    <div className="folder-sel">
                      <svg className="px" width="64" height="48" viewBox="0 0 16 12" aria-hidden="true" style={{ flex: 'none' }}>
                        <rect x="1" y="1" width="6" height="2" fill="#b9a8f7" /><rect x="0" y="3" width="16" height="9" fill="#b9a8f7" /><rect x="1" y="4" width="14" height="1" fill="#e6e1ff" />
                      </svg>
                      <div style={{ minWidth: 0 }}>
                        <div className="label">▶ {item.label}</div>
                        <div style={{ fontSize: 22 }}>{item.sub}</div>
                      </div>
                    </div>
                  )}
                </>
              )}
              <div className="hints">
                <div><span style={{ color: '#ff8aa0' }}>A</span> = {aHint}<span className="blink">▼</span></div>
                <div><span style={{ color: '#8fb0ff' }}>B</span> = {bHint}</div>
              </div>
            </div>

            <div className="controls">
              <div className="pad-wrap">
                <div className="pad" role="group" aria-label="Cruceta">
                  <button type="button" onClick={up} aria-label="Mover arriba" style={{ gridColumn: 2, gridRow: 1 }}>▲</button>
                  <button type="button" onClick={() => move(-1)} aria-label="Mover a la izquierda" style={{ gridColumn: 1, gridRow: 2 }}>◀</button>
                  <span className="hub" aria-hidden="true" />
                  <button type="button" onClick={() => move(1)} aria-label="Mover a la derecha" style={{ gridColumn: 3, gridRow: 2 }}>▶</button>
                  <button type="button" onClick={down} aria-label="Mover abajo" style={{ gridColumn: 2, gridRow: 3 }}>▼</button>
                </div>
                <span className="cap">MOVER</span>
              </div>
              <div className="ab">
                <div style={{ marginTop: 28 }}>
                  <button type="button" className="round b" onClick={back} aria-label={`B: ${bHint}`}>B</button>
                  <span className="cap">VOLVER</span>
                </div>
                <div>
                  <button type="button" className="round a" onClick={action} aria-label={`A: ${aHint}`}>A</button>
                  <span className="cap">ABRIR</span>
                </div>
              </div>
            </div>
            <div className="sorts">
              <button type="button" aria-pressed={sort === 'name'} onClick={() => { setSort('name'); setCur(0); }}>ORDEN: NOMBRE</button>
              <button type="button" aria-pressed={sort === 'date'} onClick={() => { setSort('date'); setCur(0); }}>ORDEN: FECHA</button>
            </div>
          </aside>
        </div>
      </div>

      <p className="foot">Fotos desde Google Drive. Sprites de Pokémon: PokéAPI (uso personal).</p>

      {open && photo && (
        <Viewer
          photo={photo} num={pad3(pos + 1)} total={count}
          onClose={() => setOpen(false)} onPrev={() => move(-1)} onNext={() => move(1)}
        />
      )}
    </div>
  );
}
