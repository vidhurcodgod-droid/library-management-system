import { useState } from 'react';
import {
  IconDashboard, IconCatalog, IconBorrow, IconLoans, IconMembers,
  IconSettings, IconHelp, IconMore,
} from './Icons';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { key: 'dashboard', num: '01', label: 'Dashboard', Icon: IconDashboard },
  { key: 'catalog', num: '02', label: 'Catalog', Icon: IconCatalog },
  { key: 'borrow', num: '03', label: 'Borrow', Icon: IconBorrow },
  { key: 'loans', num: '04', label: 'Borrow records', Icon: IconLoans },
  { key: 'members', num: '05', label: 'Members', Icon: IconMembers, staffOnly: true },
];

const ENDPOINTS = [
  ['/api/books/', false],
  ['/api/members/', false],
  ['/api/borrow-records/', false],
  ['/api/token/', true],
];

export default function Sidebar({ view, onNavigate }) {
  const { perms } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <aside className="mg-side" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <div className={`mg-side-panel${open ? ' is-open' : ''}`}>
        <div className="mg-side-head">
          <div className="mg-side-icon">
            <div className="mg-wordmark" style={{ fontSize: 15, lineHeight: 0.86, color: 'var(--red)' }}>M<br />a</div>
          </div>
          <div className="mg-side-label">
            <div className="mg-wordmark" style={{ fontSize: 19, lineHeight: 1 }}>Marginalia</div>
          </div>
        </div>
        <div className="mg-side-div" />

        <nav className="mg-nav">
          {NAV.filter((item) => !item.staffOnly || perms.canMembers).map(({ key, num, label, Icon }) => (
            <button
              key={key}
              className={`mg-nav-item${view === key ? ' is-active' : ''}`}
              onClick={() => onNavigate(key)}
              title={label}
            >
              <span className="mg-side-icon"><Icon /></span>
              <span className="mg-side-label"><span className="mg-nav-num">{num}</span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="mg-side-hair" />

        <div className="mg-side-block">
          <div className="mg-side-block-h">Endpoints</div>
          <div className="mg-endpoints">
            {ENDPOINTS.map(([path, warm]) => (
              <div className="mg-endpoint" key={path}>
                <span className={`mg-dot${warm ? ' is-warm' : ''}`} />
                <span>{path}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mg-side-foot-hair" />
        <div className="mg-side-foot">
          <button
            className={`mg-side-btn${view === 'settings' ? ' is-active' : ''}`}
            onClick={() => onNavigate('settings')}
            title="Settings"
          >
            <span className="mg-side-icon"><IconSettings /></span>
            <span className="mg-side-label">Settings</span>
          </button>
          <button
            className={`mg-side-btn${view === 'help' ? ' is-active' : ''}`}
            onClick={() => onNavigate('help')}
            title="Help and docs"
          >
            <span className="mg-side-icon"><IconHelp /></span>
            <span className="mg-side-label">Help &amp; docs</span>
          </button>
          <button className="mg-side-btn" title="More options">
            <span className="mg-side-icon"><IconMore /></span>
            <span className="mg-side-label">More options</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
