import { useEffect, useRef, useState } from 'react';
import { IconBell } from './Icons';
import { useLibrary } from '../context/LibraryContext';
import { whenText } from '../lib/notifications';

const MARK = {
  borrowed: '↗',
  returned: '↙',
  overdue: '!',
  added: '+',
  category: '#',
};

export default function NotificationPanel() {
  const { feed, unread, seeAll } = useLibrary();
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) seeAll();
  }

  return (
    <div className="mg-notifwrap" ref={box}>
      <button className="mg-bell" onClick={toggle} title="Notifications">
        <IconBell />
        {unread > 0 && <span className="mg-bell-dot" />}
      </button>

      {open && (
        <div className="mg-notif">
          <div className="mg-notif-head">
            <span className="mg-usercard-h" style={{ margin: 0 }}>Notifications</span>
            <span className="mg-notif-count">{feed.length}</span>
          </div>

          <div className="mg-notif-list">
            {feed.map((n) => (
              <div className={`mg-notif-row k-${n.kind}`} key={n.id}>
                <span className="mg-notif-mark">{MARK[n.kind]}</span>
                <span style={{ minWidth: 0 }}>
                  <b>{n.title}</b>
                  <i>{n.body}</i>
                </span>
                <span className="mg-notif-when">{whenText(n.at)}</span>
              </div>
            ))}
            {!feed.length && (
              <div className="mg-notif-empty">Nothing yet. Borrow something and it shows up here.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
