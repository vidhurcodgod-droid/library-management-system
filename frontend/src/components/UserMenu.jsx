import { useState, useRef } from 'react';
import { IconChevron } from './Icons';
import { useAuth } from '../context/AuthContext';

// Hover (or focus, or click) the avatar to see who is signed in, what that
// account can do, and who else you can switch to.
export default function UserMenu({ onOpenSettings }) {
  const { user, role, access, perms, accounts, signOut, dropAccount } = useAuth();
  const [open, setOpen] = useState(false);
  const timer = useRef(null);

  const show = () => { clearTimeout(timer.current); setOpen(true); };
  const hide = () => { timer.current = setTimeout(() => setOpen(false), 180); };

  const abilities = [
    ['Borrow titles', perms.canBorrow],
    ['Add books', perms.canAddBook],
    ['Add categories', perms.canAddCategory],
    ['Issue to other members', perms.canIssueToOthers],
    ['Process returns', perms.canReturn],
    ['Manage members', perms.canMembers],
  ];

  const others = accounts.filter((a) => a.username !== user.name);

  return (
    <div className="mg-usermenu" onMouseEnter={show} onMouseLeave={hide}>
      <button className="mg-user" onClick={() => setOpen((v) => !v)} onFocus={show}>
        <div className="mg-avatar">{user.initials}</div>
        <div style={{ lineHeight: 1.25, whiteSpace: 'nowrap' }}>
          <div className="mg-user-name">{user.name}</div>
          <div className="mg-user-role">{user.label}</div>
        </div>
        <IconChevron />
      </button>

      {open && (
        <div className="mg-usercard">
          <div className="mg-usercard-head">
            <div className="mg-avatar" style={{ width: 42, height: 42, fontSize: 15 }}>{user.initials}</div>
            <div style={{ minWidth: 0 }}>
              <div className="mg-usercard-name">{user.name}</div>
              <div className="mg-usercard-mail">{user.email || 'no email on file'}</div>
            </div>
          </div>

          <div className={`mg-usercard-tag t-${role}`}>{access.tag}</div>
          <p className="mg-usercard-note">{access.note}</p>

          <div className="mg-usercard-list">
            {abilities.map(([label, on]) => (
              <div className={`mg-ability${on ? ' is-on' : ''}`} key={label}>
                <span className="mg-ability-mark">{on ? '✓' : '—'}</span>
                <span>{label}</span>
              </div>
            ))}
          </div>

          {others.length > 0 && (
            <div className="mg-usercard-switch">
              <div className="mg-usercard-h">Switch to</div>
              {others.map((a) => (
                <div className="mg-switch-row" key={a.username}>
                  <button className="mg-switch-btn" onClick={() => signOut(a.email || a.username)}>
                    <span className="mg-switch-av">{(a.username[0] || '?').toUpperCase()}</span>
                    <span>
                      <b>{a.username}</b>
                      <i>{a.role}</i>
                    </span>
                  </button>
                  <button className="mg-switch-x" title="Forget this account" onClick={() => dropAccount(a.username)}>×</button>
                </div>
              ))}
            </div>
          )}

          <div className="mg-usercard-foot">
            <button className="mg-btn-quiet" onClick={() => { setOpen(false); onOpenSettings(); }}>Settings</button>
            <button className="mg-btn-quiet" onClick={() => signOut('')}>Switch user</button>
            <button className="mg-btn-return" onClick={() => signOut('')}>Sign out</button>
          </div>
        </div>
      )}
    </div>
  );
}
