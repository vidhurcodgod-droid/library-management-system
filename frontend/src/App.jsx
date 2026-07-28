import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import Gate from './components/Gate';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import BookForm from './components/BookForm';
import Dashboard from './screens/Dashboard';
import Catalog from './screens/Catalog';
import Borrow from './screens/Borrow';
import Loans from './screens/Loans';
import Members from './screens/Members';
import Settings from './screens/Settings';
import Help from './screens/Help';
import './styles/marginalia.css';

function Console() {
  const { authed, perms } = useAuth();
  const { toast, error } = useLibrary();
  const [view, setView] = useState('dashboard');
  const [theme, setTheme] = useState(() => localStorage.getItem('marginalia.theme') || 'light');
  const [modal, setModal] = useState(null); // 'book'
  const [pendingBook, setPendingBook] = useState(null);

  useEffect(() => {
    localStorage.setItem('marginalia.theme', theme);
  }, [theme]);

  // Readers and authors never see the members desk.
  useEffect(() => {
    if (view === 'members' && !perms.canMembers) setView('dashboard');
  }, [view, perms.canMembers]);

  // A librarian pressing Borrow in the catalog lands on the desk with the
  // title already on the slip.
  const issueFromCatalog = useCallback((book) => {
    setPendingBook(book);
    setView('borrow');
  }, []);

  const clearPending = useCallback(() => setPendingBook(null), []);

  return (
    <div className="mg-app" data-theme={theme}>
      <Gate />
      <div className="mg-mesh" />

      <Sidebar view={view} onNavigate={setView} />

      <main className="mg-main">
        <Topbar
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onNewBook={() => setModal('book')}
          onOpenSettings={() => setView('settings')}
        />

        {error && authed && (
          <div className="mg-empty" style={{ color: 'var(--red)', fontWeight: 600 }}>{error}</div>
        )}

        {view === 'dashboard' && <Dashboard />}
        {view === 'catalog' && <Catalog onIssue={issueFromCatalog} />}
        {view === 'borrow' && <Borrow preselect={pendingBook} onClearPreselect={clearPending} />}
        {view === 'loans' && <Loans />}
        {view === 'members' && perms.canMembers && <Members />}
        {view === 'settings' && <Settings />}
        {view === 'help' && <Help />}
      </main>

      {modal === 'book' && <BookForm onClose={() => setModal(null)} />}
      {toast && <div className={`mg-toast${toast.bad ? ' is-bad' : ''}`}>{toast.text}</div>}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LibraryProvider>
        <Console />
      </LibraryProvider>
    </AuthProvider>
  );
}
