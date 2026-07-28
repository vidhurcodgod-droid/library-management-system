import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { fmtDate, daysLate } from '../lib/format';
import { whenText } from '../lib/notifications';

export default function Settings() {
  const { user, role, access, perms } = useAuth();
  const { visibleRecords, activity, books } = useLibrary();

  // My own borrowing history — everything I took out, newest first.
  const history = useMemo(
    () => visibleRecords
      .filter((r) => r.member === user.name)
      .sort((a, b) => new Date(b.borrowedOn) - new Date(a.borrowedOn)),
    [visibleRecords, user.name],
  );

  const added = activity.filter((e) => e.kind === 'book');
  const shelves = activity.filter((e) => e.kind === 'category');

  const abilities = [
    ['Borrow titles', perms.canBorrow],
    ['Add books', perms.canAddBook],
    ['Add categories', perms.canAddCategory],
    ['Issue to other members', perms.canIssueToOthers],
    ['Process returns', perms.canReturn],
    ['Manage members', perms.canMembers],
  ];

  return (
    <section className="mg-screen">
      <div className="mg-page-head">
        <h1 className="mg-h1">Settings</h1>
        <p className="mg-page-sub">Your profile and everything this account has done at the desk.</p>
      </div>
      <div className="mg-rule" />

      <div className="mg-split">
        <div className="mg-panel-l">
          <h2 className="mg-h2" style={{ marginBottom: 24 }}>Profile</h2>

          <div className="mg-profile">
            <div className="mg-avatar" style={{ width: 64, height: 64, fontSize: 22, borderRadius: 18 }}>{user.initials}</div>
            <div>
              <div className="mg-profile-name">{user.name}</div>
              <div className="mg-profile-mail">{user.email || 'no email on file'}</div>
              <div className={`mg-usercard-tag t-${role}`} style={{ marginTop: 12 }}>{access.tag}</div>
            </div>
          </div>

          <p className="mg-access-note" style={{ marginTop: 20 }}>{access.note}</p>

          <div className="mg-profile-grid">
            <div>
              <div className="mg-member-stat-l is-blue">Borrowed, all time</div>
              <div className="mg-member-stat-v">{history.length}</div>
            </div>
            <div>
              <div className="mg-member-stat-l">Out right now</div>
              <div className="mg-member-stat-v">{history.filter((r) => !r.returnedOn).length}</div>
            </div>
            <div>
              <div className="mg-member-stat-l">Titles added</div>
              <div className="mg-member-stat-v">{added.length}</div>
            </div>
          </div>

          <div className="mg-usercard-list" style={{ marginTop: 26 }}>
            {abilities.map(([label, on]) => (
              <div className={`mg-ability${on ? ' is-on' : ''}`} key={label}>
                <span className="mg-ability-mark">{on ? '✓' : '—'}</span>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mg-panel-r">
          <h2 className="mg-h2" style={{ marginBottom: 24 }}>Borrowing history</h2>
          <div className="mg-history">
            {history.map((r) => {
              const late = daysLate(r.dueOn, r.returnedOn) > 0;
              return (
                <div className="mg-hist-row" key={r.id}>
                  <span className="mg-hist-main">
                    <b>{r.book}</b>
                    <i>{fmtDate(r.borrowedOn)} → {r.returnedOn ? fmtDate(r.returnedOn) : `due ${fmtDate(r.dueOn)}`}</i>
                  </span>
                  <span className={`mg-badge ${r.returnedOn ? 'is-done' : late ? 'is-late' : 'is-open'}`}>
                    {r.returnedOn ? 'Returned' : late ? 'Overdue' : 'Borrowed'}
                  </span>
                </div>
              );
            })}
            {!history.length && <div className="mg-notif-empty">Nothing borrowed yet.</div>}
          </div>

          {perms.canAddBook && (
            <>
              <h2 className="mg-h2" style={{ margin: '34px 0 20px 0' }}>Added by you</h2>
              <div className="mg-history">
                {[...added, ...shelves]
                  .sort((a, b) => new Date(b.at) - new Date(a.at))
                  .map((e, i) => (
                    <div className="mg-hist-row" key={`${e.at}-${i}`}>
                      <span className="mg-hist-main">
                        <b>{e.name}</b>
                        <i>{e.kind === 'book' ? 'Title' : 'Category'} · {whenText(e.at)}</i>
                      </span>
                      <span className={`mg-badge ${e.kind === 'book' ? 'is-open' : 'is-done'}`}>
                        {e.kind === 'book' ? 'Book' : 'Shelf'}
                      </span>
                    </div>
                  ))}
                {!added.length && !shelves.length && (
                  <div className="mg-notif-empty">
                    Nothing added yet. Titles you add from this browser are listed here.
                  </div>
                )}
              </div>
            </>
          )}

          {perms.canAddBook && added.length > 0 && (
            <p className="mg-page-sub" style={{ fontSize: 12.5, marginTop: 18 }}>
              {books.length} titles are catalogued in total.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
