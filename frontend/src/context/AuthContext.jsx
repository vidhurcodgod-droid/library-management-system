import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { tokens, apiMessage } from '../api/client';
import { login as apiLogin, register as apiRegister, fetchMe } from '../api/library';
import {
  roleFromEmail, ACCESS, permissions, readAccounts, rememberAccount, forgetAccount,
} from '../lib/roles';
import { initials } from '../lib/format';

const AuthContext = createContext(null);
const IDENTITY_KEY = 'marginalia.identity';

function saveIdentity(identity) {
  localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
}
function readIdentity() {
  try {
    return JSON.parse(localStorage.getItem(IDENTITY_KEY) || 'null');
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [accounts, setAccounts] = useState(() => readAccounts());
  const [prefill, setPrefill] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  // Restore the session on reload — the token is still in localStorage.
  useEffect(() => {
    const access = tokens.access();
    if (!access) { setReady(true); return; }
    const stored = readIdentity() || {};
    fetchMe()
      .then((me) => setSession(identityFrom(me, stored.role)))
      .catch(() => tokens.clear())
      .finally(() => setReady(true));
  }, []);

  // Builds the session from whatever /api/me/ says. The server is the
  // authority: role if it sends one, else is_staff, and only then the
  // sign-up choice or the email pattern.
  function identityFrom(me, preferredRole) {
    let role;
    if (me.role) role = me.role;
    else if (me.is_staff) role = 'librarian';
    else role = preferredRole || roleFromEmail(me.email || me.username);
    return {
      username: me.username,
      email: me.email || '',
      role,
      memberId: me.member_id || null,
      isStaff: !!me.is_staff,
    };
  }

  // Shared by sign-in and sign-up: swap credentials for tokens, then ask
  // the server who that actually is.
  async function authenticate(identifier, password, preferredRole) {
    const data = await apiLogin(identifier, password);
    tokens.save(data.access, data.refresh);
    const identity = identityFrom(await fetchMe(), preferredRole);
    saveIdentity(identity);
    setAccounts(rememberAccount(identity));
    setSession(identity);
    return identity;
  }

  async function signIn(identifier, password, preferredRole) {
    setError('');
    const id = identifier.trim();
    if (!id) { setError('Enter your email or username.'); return false; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return false; }
    setBusy(true);
    try {
      await authenticate(id, password, preferredRole);
      return true;
    } catch (err) {
      const status = err.response && err.response.status;
      setError(status === 401 || status === 400
        ? 'Those credentials were not recognised.'
        : apiMessage(err, 'Could not reach the library server.'));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function signUp({ username, email, password, confirm, role }) {
    setError('');
    if (!username.trim()) { setError('Pick a username.'); return false; }
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email.trim())) { setError('Enter a valid email address.'); return false; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return false; }
    if (password !== confirm) { setError('The two passwords do not match.'); return false; }
    setBusy(true);
    try {
      await apiRegister({ username: username.trim(), email: email.trim(), password });
      // Registration succeeded — log straight in so the console opens.
      await authenticate(username.trim(), password, role);
      return true;
    } catch (err) {
      setError(apiMessage(err, 'That account could not be created.'));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function signOut(nextIdentifier) {
    tokens.clear();
    localStorage.removeItem(IDENTITY_KEY);
    setSession(null);
    setPrefill(nextIdentifier || '');
    setError('');
  }

  function dropAccount(username) {
    setAccounts(forgetAccount(username));
  }

  const value = useMemo(() => {
    const role = session ? session.role : 'reader';
    const handle = session ? session.username : '';
    return {
      ready, busy, error, setError,
      authed: !!session,
      role,
      access: ACCESS[role],
      perms: permissions(role),
      accounts,
      prefill,
      setPrefill,
      user: {
        name: handle || 'Guest',
        email: session ? session.email : '',
        memberId: session ? session.memberId : null,
        label: ACCESS[role].label,
        initials: initials(handle || 'Guest'),
      },
      signIn, signUp, signOut, dropAccount,
    };
  }, [session, error, busy, ready, accounts, prefill]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
