import { useEffect, useRef, useState } from 'react';

/** Imagen con animación de carga (Poké Ball que se sacude) hasta que termina de bajar. */
function PhotoInner({ src, alt = '', className = '', placeholder, lazy = false }) {
  const [state, setState] = useState('loading'); // loading | ready | error
  const ref = useRef();

  // Si el navegador ya la tenía en caché, onLoad puede dispararse antes de hidratar.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth) setState('ready');
  }, []);

  return (
    <span className={`ph ph-${state}`}>
      {placeholder && state !== 'ready' && <img className="ph-blur" src={placeholder} alt="" aria-hidden="true" />}
      <img
        ref={ref}
        className={className}
        src={src}
        alt={alt}
        loading={lazy ? 'lazy' : undefined}
        decoding="async"
        onLoad={() => setState('ready')}
        onError={() => setState('error')}
      />
      {state === 'loading' && (
        <span className="ph-loader" role="status" aria-label="Cargando foto">
          <span className="ball" aria-hidden="true" />
          <span className="ph-text" aria-hidden="true">CARGANDO</span>
        </span>
      )}
      {state === 'error' && (
        <span className="ph-loader" role="alert">
          <span className="ph-text">NO SE PUDO CARGAR</span>
        </span>
      )}
    </span>
  );
}

/** `key={src}` reinicia el estado de carga cada vez que cambia la foto. */
export default function Photo(props) {
  return <PhotoInner key={props.src} {...props} />;
}
