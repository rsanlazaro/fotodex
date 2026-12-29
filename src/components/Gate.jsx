import { useCallback, useEffect, useRef, useState } from 'react';
import { getSession, login } from '../api.js';
import { pad2 } from '../format.js';
import { SNORLAX } from '../sprites.js';
import PokeImg from './PokeImg.jsx';

const openingDate = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** Cierra el paso a la galería: cuenta atrás hasta la apertura y luego contraseña. */
export default function Gate({ children }) {
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);

  const check = useCallback(async () => {
    try {
      const s = await getSession();
      setSession({ ...s, offset: s.now - Date.now() });
      setError(null);
    } catch (err) {
      setError(err);
    }
  }, []);

  useEffect(() => {
    check();
    window.addEventListener('access:closed', check);
    return () => window.removeEventListener('access:closed', check);
  }, [check]);

  // El nombre y de qué trata la app no se muestran hasta que termina la cuenta atrás.
  const revealed = session?.state === 'password' || session?.state === 'open';
  useEffect(() => { document.title = revealed ? 'Álbum de entrenador' : 'Próximamente'; }, [revealed]);

  if (session?.state === 'open') return children;

  let content;
  if (session?.state === 'locked') content = <Countdown session={session} onZero={check} onOpen={check} />;
  else if (session?.state === 'password') content = <Password onOpen={check} />;
  else if (error) {
    content = (
      <>
        <p className="status error" role="alert">
          No se pudo cargar: {error.message}
          {error.code === 'not_configured' && <><br />Revisa las variables de entorno en Netlify.</>}
        </p>
        <button type="button" className="btn" onClick={check}>REINTENTAR</button>
      </>
    );
  } else content = <p className="status">Cargando<span className="blink">…</span></p>;

  return (
    <div className="page">
      <div className="device gate">
        <header className="top">
          <div className="lens" aria-hidden="true"><span /></div>
          <div className="leds" aria-hidden="true">
            <span style={{ background: '#ff5a7a' }} /><span style={{ background: '#ffd75e' }} /><span style={{ background: '#5fd38a' }} />
          </div>
          <div className="title">
            <h1>{revealed ? 'FOTODEX' : '???'}</h1>
            <p>{revealed ? 'Álbum de entrenador' : 'Próximamente'}</p>
          </div>
        </header>
        <div className="bezel">
          <div className="bezel-dots" aria-hidden="true"><span /><span /></div>
          <main className="screen gate-screen">{content}</main>
        </div>
      </div>
      <p className="foot">Sprites de Pokémon: PokéAPI (uso personal).</p>
    </div>
  );
}

function Countdown({ session, onZero, onOpen }) {
  const left = () => Math.max(0, Math.ceil((session.unlockAt - (Date.now() + session.offset)) / 1000));
  const [seconds, setSeconds] = useState(left);
  const lastCheck = useRef(0);

  useEffect(() => {
    const tick = () => {
      const s = left();
      setSeconds(s);
      // Al llegar a cero decide el servidor. Si falla la red, se vuelve a intentar cada 3 segundos.
      if (s === 0 && Date.now() - lastCheck.current > 3000) {
        lastCheck.current = Date.now();
        onZero();
      }
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [session, onZero]);

  const parts = [
    ['DÍAS', Math.floor(seconds / 86400)],
    ['HORAS', Math.floor(seconds / 3600) % 24],
    ['MIN', Math.floor(seconds / 60) % 60],
    ['SEG', seconds % 60],
  ];

  return (
    <>
      <h2>ABRE EN AÑO NUEVO</h2>
      <div className="count" role="timer" aria-label="Tiempo que falta para abrir">
        {parts.map(([label, n]) => <div key={label}><b>{pad2(n)}</b><span>{label}</span></div>)}
      </div>
      <PokeImg className="snorlax asleep" sources={SNORLAX} alt="Snorlax dormido" />
      <p className="gate-dialog">
        ¡Un SNORLAX dormido bloquea el camino! Despertará el {openingDate.format(session.unlockAt)} (hora de Ciudad de México).
      </p>
      {/* Con la contraseña de prueba se entra antes de tiempo; la normal todavía no sirve. */}
      <PasswordForm onOpen={onOpen} autoFocus={false} />
    </>
  );
}

function Password({ onOpen }) {
  return (
    <>
      <h2>¡SNORLAX DESPERTÓ!</h2>
      <PokeImg className="snorlax" sources={SNORLAX} alt="Snorlax despierto" />
      <p className="gate-dialog">Solo deja pasar a quien sepa la contraseña.<span className="blink">▼</span></p>
      <PasswordForm onOpen={onOpen} />
    </>
  );
}

function PasswordForm({ onOpen, autoFocus = true }) {
  const [password, setPassword] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await login(password);
      await onOpen();
    } catch (err) {
      setError(err.message === 'Error 429' ? 'Demasiados intentos. Espera un minuto.' : err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="gate-form" onSubmit={submit}>
      <label htmlFor="access-password">Contraseña</label>
      <input id="access-password" type="password" autoComplete="current-password" required autoFocus={autoFocus}
        value={password} onChange={(e) => setPassword(e.target.value)} />
      <button type="submit" className="btn alt" disabled={sending}>{sending ? '...' : 'ENTRAR'}</button>
      {error && <span className="gate-error" role="alert">{error}</span>}
    </form>
  );
}
