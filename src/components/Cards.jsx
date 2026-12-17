import Photo from './Photo.jsx';
import Sprite from './Sprite.jsx';

function FolderIcon() {
  return (
    <svg className="px" width="45%" viewBox="0 0 16 12" aria-hidden="true">
      <rect x="1" y="1" width="6" height="2" fill="#1b1736" /><rect x="2" y="2" width="4" height="1" fill="#b9a8f7" />
      <rect x="0" y="3" width="16" height="9" fill="#1b1736" /><rect x="1" y="4" width="14" height="7" fill="#b9a8f7" />
      <rect x="1" y="4" width="14" height="1" fill="#e6e1ff" /><rect x="1" y="10" width="14" height="1" fill="#8f78e6" />
    </svg>
  );
}

export function FolderCard({ item, on, onClick }) {
  return (
    <div className="cell">
      <button
        type="button"
        className={`card${on ? ' on' : ''}`}
        style={{ '--bar': '#6b3fb3', '--art': item.bg }}
        onClick={onClick}
        aria-label={`Abrir carpeta ${item.label}`}
        aria-current={on ? 'true' : undefined}
        data-cursor={on || undefined}
      >
        <div className="card-bar"><span>{item.tag}</span><span>{on ? <>◀<span className="here-txt"> AQUÍ</span></> : ''}</span></div>
        <div className="card-art"><FolderIcon /></div>
        <div className="card-info">
          <span className="card-label" title={item.label}>{item.label}</span>
          <span className="card-sub">{item.sub}</span>
        </div>
      </button>
      <Sprite seed={item.id} />
    </div>
  );
}

export function PhotoCard({ photo, num, on, onClick }) {
  return (
    <div className="cell">
      <button
        type="button"
        className={`card${on ? ' on' : ''}`}
        style={{ '--bar': '#2f50b8' }}
        onClick={onClick}
        aria-label={`Seleccionar ${photo.name}`}
        aria-current={on ? 'true' : undefined}
        data-cursor={on || undefined}
      >
        <div className="card-bar"><span>Nº {num}</span><span>{on ? <>◀<span className="here-txt"> AQUÍ</span></> : ''}</span></div>
        <div className="card-art"><Photo className="photo" src={photo.thumb} lazy /></div>
        <div className="card-info">
          <span className="card-name" title={photo.name}>{photo.name}</span>
          <span className="card-sub">{photo.dateLabel}</span>
        </div>
      </button>
      <Sprite seed={photo.id} />
    </div>
  );
}
