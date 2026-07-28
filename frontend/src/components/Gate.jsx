import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { roleFromEmail, ROLE_CHOICES } from '../lib/roles';

const SHELF = [
  ['Fiction', 418], ['Science', 236], ['History', 198], ['Philosophy', 142],
  ['Poetry', 96], ['Biography', 88], ['Reference', 64], ["Children's", 42],
];

const FAN = [
  { bg: 'var(--red-t)', ring: 'var(--red)', anim: 'fan1', delay: 1500 },
  { bg: 'var(--panel)', ring: 'var(--ink)', anim: 'fan2', delay: 1600 },
  { bg: 'var(--ink)', ring: null, anim: 'fan3', delay: 1700 },
  { bg: 'var(--panel)', ring: 'var(--ink)', anim: 'fan4', delay: 1800 },
  { bg: 'var(--orange-t)', ring: 'var(--orange)', anim: 'fan5', delay: 1900 },
];

function Reader({ side }) {
  const solid = side === 'left';
  return (
    <div
      style={{
        position: 'absolute',
        left: solid ? '6%' : undefined,
        right: solid ? undefined : '18%',
        bottom: solid ? 30 : 22,
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9,
        animation: solid
          ? 'riseFig 760ms cubic-bezier(0.22,0.61,0.36,1) 2000ms both, bob 6.4s ease-in-out 2760ms infinite'
          : 'riseFig 760ms cubic-bezier(0.22,0.61,0.36,1) 2160ms both, bob 7.6s ease-in-out 2920ms infinite',
      }}
    >
      <div style={{
        width: solid ? 26 : 22, height: solid ? 26 : 22, borderRadius: 99,
        background: solid ? 'var(--ink)' : 'transparent',
        boxShadow: solid ? undefined : 'inset 0 0 0 3px var(--ink)',
        transformOrigin: 'bottom center',
        animation: `tilt ${solid ? '5.2s' : '6.4s'} ease-in-out ${solid ? '2900ms' : '3200ms'} infinite`,
      }} />
      <div style={{
        position: 'relative', width: solid ? 56 : 48, height: solid ? 42 : 36,
        background: solid ? 'var(--ink)' : 'transparent',
        boxShadow: solid ? undefined : 'inset 0 0 0 3px var(--ink)',
      }}>
        <div style={{
          position: 'absolute', left: solid ? -13 : -12, bottom: solid ? 4 : 3,
          width: solid ? 22 : 20, height: solid ? 7 : 6, background: 'var(--ink)',
          transformOrigin: 'right center',
          transform: solid ? 'rotate(16deg)' : undefined,
          animation: solid ? undefined : 'armTurn 6.4s ease-in-out 3200ms infinite',
        }} />
        <div style={{
          position: 'absolute', right: solid ? -13 : -12, bottom: solid ? 4 : 3,
          width: solid ? 22 : 20, height: solid ? 7 : 6, background: 'var(--ink)',
          transformOrigin: 'left center',
          transform: solid ? undefined : 'rotate(-16deg)',
          animation: solid ? 'armTurn 5.2s ease-in-out 2900ms infinite' : undefined,
        }} />
      </div>
      <div style={{ position: 'relative', display: 'flex', perspective: '620px' }}>
        <div style={{ width: solid ? 42 : 36, height: solid ? 28 : 24, background: solid ? 'var(--red)' : 'var(--blue)' }} />
        <div style={{ width: solid ? 42 : 36, height: solid ? 28 : 24, background: solid ? 'var(--orange)' : 'var(--ink)' }} />
        <div style={{
          position: 'absolute', left: solid ? 42 : 0, top: 0,
          width: solid ? 42 : 36, height: solid ? 28 : 24,
          background: 'var(--panel)', boxShadow: 'inset 0 0 0 1px var(--line-strong)',
          transformOrigin: solid ? 'left center' : 'right center',
          animation: solid
            ? 'pageOver 5.2s ease-in-out 2900ms infinite'
            : 'pageOver 6.4s ease-in-out 3500ms infinite',
        }} />
      </div>
    </div>
  );
}

export default function Gate() {
  const { authed, signIn, signUp, error, setError, busy, accounts, prefill, setPrefill } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [confirm, setConfirm] = useState('');
  const [role, setRole] = useState('reader');

  // The desk opens itself a moment after the curtain lifts.
  useEffect(() => {
    const t = setTimeout(() => { if (!authed) setOpen(true); }, 2600);
    return () => clearTimeout(t);
  }, [authed]);

  // Coming back from "switch user": open on sign-in with the name filled in.
  useEffect(() => {
    if (!prefill) return;
    setMode('signin');
    setEmail(prefill);
    setPassword('');
    setOpen(true);
    setPrefill('');
  }, [prefill, setPrefill]);

  const looksLikeEmail = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email.trim());
  const detected = looksLikeEmail ? roleFromEmail(email) : null;
  const detectLabel = detected
    ? { reader: 'Reader account', author: 'Author account', librarian: 'Librarian account' }[detected]
    : 'Awaiting email';

  function switchMode(next) {
    setMode(next);
    setError('');
    setPassword('');
    setConfirm('');
  }

  async function submit() {
    const ok = mode === 'signin'
      ? await signIn(email, password)
      : await signUp({ username, email, password, confirm, role });
    if (ok) { setOpen(false); setPassword(''); setConfirm(''); }
  }

  return (
    <div className={`mg-gate${authed ? ' is-open' : ''}`}>
      <div className="mg-curtain">
        <div className="mg-curtain-kicker">Opening the shelves</div>
        <div className="mg-curtain-word"><span>Marginalia</span></div>
      </div>

      <div className="mg-landing">
        <div className="mg-art">
          <div className="mg-art-cluster">
            <div style={{ position: 'absolute', inset: 0, animation: 'spin 68s linear infinite' }}>
              <svg width="430" height="430" viewBox="0 0 40 40">
                <path d="M20 1 37 10.5 37 29.5 20 39 3 29.5 3 10.5Z" fill="none" stroke="var(--orange)" strokeWidth="0.6" opacity="0.55" />
              </svg>
            </div>
            <div style={{ position: 'absolute', inset: 42, animation: 'spin 44s linear infinite reverse' }}>
              <svg width="346" height="346" viewBox="0 0 40 40">
                <path d="M20 1 37 10.5 37 29.5 20 39 3 29.5 3 10.5Z" fill="none" stroke="var(--line-strong)" strokeWidth="0.5" />
              </svg>
            </div>
            <div style={{ position: 'absolute', inset: 0, animation: 'spin 16s linear infinite' }}>
              <div style={{ position: 'absolute', left: '50%', top: -7, width: 14, height: 14, marginLeft: -7, background: 'var(--red)' }} />
            </div>
            <div style={{ position: 'absolute', inset: 0, animation: 'spin 26s linear infinite reverse' }}>
              <div style={{ position: 'absolute', left: '50%', top: 30, width: 9, height: 9, marginLeft: -4.5, background: 'var(--blue)' }} />
            </div>

            <div className="mg-fan">
              {FAN.map((f) => (
                <i
                  key={f.anim}
                  style={{
                    background: f.bg,
                    boxShadow: f.ring ? `inset 0 0 0 2px ${f.ring}` : undefined,
                    animation: `${f.anim} 900ms cubic-bezier(0.34,1.4,0.64,1) ${f.delay}ms both`,
                  }}
                >
                  {f.anim === 'fan3' && (
                    <>
                      <span style={{ position: 'absolute', left: 14, top: 18, right: 14, height: 2, background: 'rgba(255,255,255,0.5)' }} />
                      <span style={{ position: 'absolute', left: 14, top: 28, width: 46, height: 2, background: 'rgba(255,255,255,0.28)' }} />
                    </>
                  )}
                </i>
              ))}
            </div>

            <Reader side="left" />
            <Reader side="right" />
          </div>
        </div>

        <div className="mg-landing-top">
          <div className="mg-landing-mark">Margi<br />nalia</div>
          <button className="mg-btn-primary" onClick={() => setOpen(true)}>Log in</button>
        </div>

        <div className="mg-landing-body">
          <div className="mg-eyebrow" style={{ animation: 'fadeIn 600ms ease 1500ms both' }}>Welcome to the world of</div>
          <h1 className="mg-landing-h1">
            <span className="mg-line"><span style={{ animation: 'wordUp 820ms cubic-bezier(0.22,0.61,0.36,1) 1550ms both' }}>Every book</span></span>
            <span className="mg-line"><span style={{ animation: 'wordUp 820ms cubic-bezier(0.22,0.61,0.36,1) 1680ms both' }}>accounted <em className="mg-serif">for</em>.</span></span>
          </h1>
          <p className="mg-landing-p">
            1,284 titles across nine categories, 496 members, one desk. Sign in as a reader, an author
            or a librarian — the console opens only what your role allows.
          </p>
        </div>

        <div className="mg-marquee">
          <div className="mg-marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} style={{ display: 'flex', alignItems: 'stretch' }}>
                {SHELF.map(([name, count]) => (
                  <div className="mg-marquee-cell" key={`${copy}-${name}`}>
                    <b>{name}</b><i>{count}</i>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {open && (
        <div className="mg-modal">
          <button className="mg-modal-scrim" aria-label="Close" onClick={() => { setOpen(false); setError(''); }} />
          <div className="mg-modal-card">
            <div className="mg-modal-kicker">{mode === 'signin' ? 'Sign in' : 'Create account'}</div>
            <h2>{mode === 'signin' ? 'Sign in to the desk' : 'Join the library'}</h2>
            <p>
              {mode === 'signin'
                ? 'Your credentials decide what the console unlocks — staff accounts open the full desk.'
                : 'Registering creates your member profile, so you can borrow the moment you are in.'}
            </p>

            <div className="mg-tabs">
              <button className={`mg-tab${mode === 'signin' ? ' is-active' : ''}`} onClick={() => switchMode('signin')}>Sign in</button>
              <button className={`mg-tab${mode === 'signup' ? ' is-active' : ''}`} onClick={() => switchMode('signup')}>Sign up</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {mode === 'signup' && (
                <label className="mg-field">
                  <span>Username</span>
                  <input
                    className="mg-input"
                    value={username}
                    placeholder="v.kumar"
                    autoComplete="username"
                    onChange={(e) => { setUsername(e.target.value); setError(''); }}
                  />
                </label>
              )}

              <label className="mg-field">
                <span>{mode === 'signin' ? 'Email or username' : 'Email'}</span>
                <input
                  className="mg-input"
                  type="text"
                  autoComplete={mode === 'signin' ? 'username' : 'email'}
                  value={email}
                  placeholder="name@lib.marginalia.org"
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && submit()}
                />
              </label>

              <label className="mg-field">
                <span>Password</span>
                <input
                  className="mg-input"
                  type="password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  placeholder="••••••••"
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && submit()}
                />
              </label>

              {mode === 'signup' && (
                <>
                  <label className="mg-field">
                    <span>Confirm password</span>
                    <input
                      className="mg-input"
                      type="password"
                      autoComplete="new-password"
                      value={confirm}
                      placeholder="••••••••"
                      onChange={(e) => { setConfirm(e.target.value); setError(''); }}
                      onKeyDown={(e) => e.key === 'Enter' && submit()}
                    />
                  </label>

                  <div className="mg-field">
                    <span>Account type</span>
                    <div className="mg-choices">
                      {ROLE_CHOICES.map((c) => (
                        <button
                          key={c.key}
                          className={`mg-choice${role === c.key ? ' is-active' : ''}`}
                          onClick={() => setRole(c.key)}
                        >
                          <b>{c.label}</b>
                          <i>{c.note}</i>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {mode === 'signin' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 20 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--muted)' }}>Detected</span>
                  <span className={`mg-detect${detected ? ' is-on' : ''}`}>{detectLabel}</span>
                </div>
              )}

              {mode === 'signin' && accounts.length > 0 && (
                <div className="mg-recent">
                  <span className="mg-recent-h">Recent</span>
                  {accounts.map((a) => (
                    <button key={a.username} className="mg-recent-chip" onClick={() => { setEmail(a.email || a.username); setError(''); }}>
                      {a.username}
                    </button>
                  ))}
                </div>
              )}

              {error && <div className="mg-error">{error}</div>}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginTop: 26 }}>
              <button className="mg-btn-quiet" onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}>
                {mode === 'signin' ? 'Create an account' : 'I already have one'}
              </button>
              <button className="mg-btn-primary" onClick={submit} disabled={busy}>
                {busy ? 'Working…' : mode === 'signin' ? 'Enter console' : 'Create account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
