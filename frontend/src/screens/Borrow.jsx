import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { fmtDate, daysLate } from '../lib/format';

function inDays(n) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}

export default function Borrow({ preselect, onClearPreselect }) {
  const { perms, user } = useAuth();
  const { books, members, records, actions, loading } = useLibrary();
  const [picked, setPicked] = useState(preselect || null);
  const [member, setMember] = useState('');
  const [due, setDue] = useState(inDays(14));
  const [query, setQuery] = useState('');
  const [issuing, setIssuing] = useState(false);

  useEffect(() => {
    if (preselect) { setPicked(preselect); onClearPreselect(); }
  }, [preselect, onClearPreselect]);

  const shelf = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? books.filter((b) => [b.title, b.author, b.isbn, b.category].join(' ').toLowerCase().includes(q))
      : books;
    return [...list].sort((a, b) => (b.available > 0) - (a.available > 0));
  }, [books, query]);

  const open = records.filter((r) => !r.returnedOn).slice(0, 6);
  const ready = picked && picked.available > 0 && (!perms.canIssueToOthers || member);

  async function issue() {
    if (!ready) return;
    setIssuing(true);
    const ok = await actions.borrow(picked, {
      memberId: perms.canIssueToOthers ? Number(member) : undefined,
      dueDate: due,
    });
    setIssuing(false);
    if (ok) { setPicked(null); setMember(''); setDue(inDays(14)); }
  }

  return (
    <section className="mg-screen">
      <div className="mg-page-head">
        <h1 className="mg-h1">Borrow</h1>
        <p className="mg-page-sub">
          Pick a title, set the date it comes back, and issue the loan. The record lands in
          /api/borrow-records/ as borrowed and one available copy comes off the title.
        </p>
      </div>
      <div className="mg-rule" />

      <div className="mg-borrow">
        <div className="mg-panel-l">
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 22 }}>
            <h2 className="mg-h2">On the shelves</h2>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--muted)' }}>
              {shelf.filter((b) => b.available > 0).length} available
            </span>
          </div>

          <input
            className="mg-input"
            value={query}
            placeholder="Filter by title, author or ISBN"
            onChange={(e) => setQuery(e.target.value)}
            style={{ marginBottom: 18 }}
          />

          <div className="mg-picklist">
            {loading && <div className="mg-empty" style={{ padding: '20px 0' }}>Reading the shelves…</div>}
            {!loading && !shelf.length && <div className="mg-empty" style={{ padding: '20px 0' }}>Nothing matches that.</div>}
            {shelf.map((b) => {
              const out = b.available <= 0;
              const on = picked && picked.id === b.id;
              return (
                <button
                  key={b.id}
                  className={`mg-pick${on ? ' is-picked' : ''}${out ? ' is-out' : ''}`}
                  disabled={out}
                  onClick={() => setPicked(b)}
                >
                  <span className="mg-pick-main">
                    <b>{b.title}</b>
                    <i>{b.author} · {b.category}</i>
                  </span>
                  <span className={`mg-stock${out ? ' is-out' : ''}`}>{b.available} / {b.total} free</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mg-panel-r">
          <h2 className="mg-h2" style={{ marginBottom: 22 }}>Issue a loan</h2>

          <div className="mg-slip">
            {picked ? (
              <>
                <div className="mg-slip-kicker">{String(picked.category).toUpperCase()}</div>
                <div className="mg-slip-title">{picked.title}</div>
                <div className="mg-slip-author">{picked.author}</div>
                <div className="mg-slip-isbn">{picked.isbn}</div>
              </>
            ) : (
              <div className="mg-slip-empty">No title selected. Pick one from the shelves.</div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 20 }}>
            <label className="mg-field">
              <span>Borrower</span>
              {perms.canIssueToOthers ? (
                <select className="mg-input" value={member} onChange={(e) => setMember(e.target.value)}>
                  <option value="">Select a member…</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.name} — {m.email}</option>)}
                </select>
              ) : (
                <div className="mg-static-field">{user.name} (you)</div>
              )}
            </label>

            <label className="mg-field">
              <span>Due back</span>
              <input className="mg-input" type="date" value={due} min={inDays(1)} onChange={(e) => setDue(e.target.value)} />
            </label>

            <div className="mg-quickdates">
              {[7, 14, 21, 30].map((d) => (
                <button key={d} className={`mg-pill is-cool${due === inDays(d) ? ' is-active' : ''}`} onClick={() => setDue(inDays(d))}>
                  {d} days
                </button>
              ))}
            </div>

            <button className="mg-btn-primary" style={{ width: '100%' }} disabled={!ready || issuing} onClick={issue}>
              {issuing ? 'Issuing…' : 'Issue loan'}
            </button>

            {picked && picked.available <= 0 && (
              <div className="mg-error">Every copy of this title is out. It has to come back first.</div>
            )}
            {perms.canIssueToOthers && picked && !member && (
              <div className="mg-hint">Choose which member the copy is going to.</div>
            )}
          </div>
        </div>
      </div>

      <div className="mg-rule" />

      <div className="mg-overdue">
        <h2 className="mg-h2" style={{ marginBottom: 22 }}>Currently out</h2>
        <div className="mg-overdue-head">
          <span>Title</span><span>Member</span><span>Due</span><span>Status</span>
        </div>
        <div className="mg-rule-left" />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {open.map((r) => {
            const late = daysLate(r.dueOn) > 0;
            return (
              <div className={`mg-overdue-row${late ? '' : ' is-cool'}`} key={r.id}>
                <span className="mg-t-title">{r.book}</span>
                <span className="mg-t-member">{r.member}</span>
                <span className={late ? 'mg-t-late' : 'mg-loan-due'}>{fmtDate(r.dueOn)}</span>
                <span className={`mg-badge ${late ? 'is-late' : 'is-open'}`}>{late ? 'Overdue' : 'Borrowed'}</span>
              </div>
            );
          })}
          {!open.length && (
            <div className="mg-overdue-row" style={{ gridTemplateColumns: '1fr' }}>
              <span className="mg-t-member">Nothing is out on loan right now.</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
