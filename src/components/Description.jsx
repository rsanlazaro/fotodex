import { useEffect, useState } from 'react';
import { saveDescription } from '../api.js';

const PIN_KEY = 'fotodex-pin';

/** Descripción tipo entrada de Pokédex, guardada en el campo "description" del archivo en Drive. */
export default function Description({ photo, onSaved, editing, setEditing }) {
  const [draft, setDraft] = useState('');
  const [pin, setPin] = useState(() => sessionStorage.getItem(PIN_KEY) || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setError(''); }, [photo.id, editing]);

  const start = () => { setDraft(photo.description); setEditing(true); };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await saveDescription(photo.id, draft.trim(), pin);
      sessionStorage.setItem(PIN_KEY, pin);
      onSaved(photo.id, res.description);
      setEditing(false);
    } catch (err) {
      if (err.code === 'bad_pin') sessionStorage.removeItem(PIN_KEY);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="desc-box">
      <div className="desc-head">
        <span>DESCRIPCIÓN</span>
        {!editing && <button type="button" className="key" onClick={start}>✎ EDITAR</button>}
      </div>
      {!editing ? (
        <p className={`desc-text${photo.description ? '' : ' none'}`}>
          {photo.description || 'Sin descripción. Escríbela con ✎ o en el campo Descripción del archivo en Drive.'}
        </p>
      ) : (
        <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label htmlFor="desc-input">Texto corto (máx. 140)</label>
          <textarea id="desc-input" maxLength={140} rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
          <label htmlFor="pin-input">Clave de edición</label>
          <input id="pin-input" type="password" autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value)} />
          {error && <span className="desc-error" role="alert">{error}</span>}
          <div className="desc-actions">
            <button type="button" className="key" onClick={() => setEditing(false)}>CANCELAR</button>
            <button type="submit" className="key primary" disabled={saving}>{saving ? 'GUARDANDO…' : 'GUARDAR'}</button>
          </div>
        </form>
      )}
    </div>
  );
}
