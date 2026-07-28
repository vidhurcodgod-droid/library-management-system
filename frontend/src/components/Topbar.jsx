import { IconSearch, IconSun, IconMoon } from './Icons';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import UserMenu from './UserMenu';
import NotificationPanel from './NotificationPanel';

export default function Topbar({ theme, onToggleTheme, onNewBook, onOpenSettings }) {
  const { perms } = useAuth();
  const { search, setSearch, actions } = useLibrary();

  return (
    <header className="mg-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '0 1 auto', minWidth: 0 }}>
        <div className="mg-header-mark">Marginalia</div>
      </div>

      <div className="mg-search-wrap">
        <div className={`mg-search${search ? ' is-filled' : ''}`}>
          <span className="mg-search-ico"><IconSearch /></span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="title, isbn, author__name"
            aria-label="Search the catalog"
          />
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '0 0 auto' }}>
        <button className="mg-icon-btn" onClick={onToggleTheme} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'}`}>
          {theme === 'dark' ? <IconMoon /> : <IconSun />}
        </button>

        {perms.canExport && (
          <button className="mg-btn-outline" onClick={actions.exportCsv}>Export CSV</button>
        )}
        {perms.canAddBook && (
          <button className="mg-btn-new" onClick={onNewBook}>+ New book</button>
        )}

        <NotificationPanel />

        <div className="mg-vdiv" />

        <UserMenu onOpenSettings={onOpenSettings} />
      </div>
    </header>
  );
}
