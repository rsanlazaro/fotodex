import { useEffect, useRef } from 'react';
import Photo from './Photo.jsx';
import Sprite from './Sprite.jsx';

export default function Viewer({ photo, num, total, onClose, onPrev, onNext }) {
  const closeRef = useRef();
  useEffect(() => { closeRef.current?.focus(); }, []);

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="viewer" role="dialog" aria-modal="true" aria-label={`Vista ampliada de ${photo.name}`}>
        <div className="viewer-head">
          <span>Nº {num} / {total}</span>
          <button ref={closeRef} type="button" className="btn close" onClick={onClose} aria-label="Cerrar">X</button>
        </div>
        <div className="viewer-photo">
          <Photo src={photo.large} alt={photo.description || photo.name} placeholder={photo.thumb} />
        </div>
        <div className="dialog">
          <span style={{ color: '#f6f5ff' }}>¡Has encontrado <strong>{photo.name}</strong>!</span><br />
          <span className="small">{photo.dateSource === 'upload' ? 'Subida' : 'Tomada'} el {photo.dateLabel}</span><br />
          <span className="small" style={{ color: photo.description ? '#f6f5ff' : '#8e9be6' }}>
            {photo.description || 'Sin descripción.'}
          </span>
          <Sprite seed={photo.id} />
        </div>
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
