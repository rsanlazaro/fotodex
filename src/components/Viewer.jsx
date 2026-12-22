import { useEffect, useRef, useState } from 'react';
import Photo from './Photo.jsx';
import Sprite from './Sprite.jsx';
import { useSwipe } from '../swipe.jsx';

export default function Viewer({ photo, num, total, onClose, onPrev, onNext }) {
  const closeRef = useRef();
  // Los detalles se quedan abiertos o cerrados al pasar a la foto anterior/siguiente.
  const [details, setDetails] = useState(false);
  const viewerRef = useRef();
  // Deslizar el dedo sobre la foto: izquierda = siguiente, derecha = anterior.
  const swipe = useSwipe(onPrev, onNext);
  // Al abrir los detalles en pantallas bajas, baja el scroll de la ventana para que se vean.
  useEffect(() => {
    const v = viewerRef.current;
    if (details && v) v.scrollTop = v.scrollHeight;
  }, [details]);
  useEffect(() => { closeRef.current?.focus(); }, []);

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={viewerRef} className="viewer" role="dialog" aria-modal="true" aria-label={`Vista ampliada de ${photo.name}`}>
        <div className="viewer-head">
          <span>Nº {num} / {total}</span>
          <button ref={closeRef} type="button" className="btn close" onClick={onClose} aria-label="Cerrar">X</button>
        </div>
        <div className={`viewer-photo swipe${swipe.dir ? ` slide-${swipe.dir}` : ''}`} {...swipe.handlers}>
          <Photo src={photo.large} alt={photo.description || photo.name} placeholder={photo.thumb} />
        </div>
        <div className="dialog">
          <p className="dialog-line">¡Has encontrado <strong>{photo.name}</strong>!</p>
          <button
            type="button" className="key details-btn" aria-expanded={details} aria-controls="viewer-details"
            onClick={() => setDetails((d) => !d)}
          >
            {details ? 'OCULTAR DETALLES ▲' : 'DETALLES ▼'}
          </button>
          <Sprite seed={photo.id} />
        </div>
        {details && (
          <div className="details" id="viewer-details">
            <div className="details-row"><span className="details-key">FECHA</span>
              <span>{photo.dateSource === 'upload' ? 'Subida' : 'Tomada'} el {photo.dateLabel}</span></div>
            <div className="details-row"><span className="details-key">DESCRIPCIÓN</span>
              <span className={photo.description ? '' : 'none'}>{photo.description || 'Sin descripción.'}</span></div>
          </div>
        )}
        <div className="viewer-nav">
          <button type="button" className="btn" onClick={onPrev}>◀ ANTERIOR</button>
          {photo.driveUrl && (
            <a className="btn alt" href={photo.driveUrl} target="_blank" rel="noreferrer">ABRIR EN DRIVE</a>
          )}
          <button type="button" className="btn" onClick={onNext}>SIGUIENTE ▶</button>
        </div>
      </div>
    </div>
  );
}
