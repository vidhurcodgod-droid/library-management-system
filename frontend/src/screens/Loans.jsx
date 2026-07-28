import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { fmtDate, fmtShort, daysLate } from '../lib/format';

const FILTERS = ['All', 'Borrowed', 'Returned', 'Overdue'];

export default function Loans() {
  const { perms, role } = useAuth();
  const { visibleRecords: records, actions, loading } = useLibrary();
  const [filter, setFilter] = useState('All');

  const shown = useMemo(() => {
    if (filter === 'Borrowed') return records.filter((r) => !r.returnedOn);
    if (filter === 'Returned') return records.filter((r) => r.returnedOn);
    if (filter === 'Overdue') return records.filter((r) => !r.returnedOn && daysLate(r.dueOn) > 0);
    return records;
  }, [records, filter]);

  return (
    <section className="mg-screen">
      <div className="mg-page-head">
        <h1 className="mg-h1">Borrow records</h1>
        <p className="mg-page-sub">
          {role === 'librarian'
            ? 'Every loan at the desk. Returning a record restores one available copy on the parent title.'
            : role === 'author'
              ? 'Loans against titles you added, plus your own borrowing.'
              : 'Your own borrowing. The rest of the desk is private to the librarians.'}
        </p>
      </div>
      <div className="mg-rule" />

      <div className="mg-filters">
        {FILTERS.map((f) => (
          <button
            key={f}
            className={`mg-pill${f === 'Overdue' ? '' : ' is-cool'}${filter === f ? ' is-active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'All' ? `All (${records.length})` : f}
          </button>
        ))}
      </div>

      <div className="mg-loans">
        <div className="mg-loan-head">
          <span>ID</span><span>Book</span><span>Member</span><span>Borrowed</span><span>Due</span><span>Status</span><span />
        </div>
        <div className="mg-rule-left" />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {loading && <div className="mg-empty">Reading /api/borrow-records/…</div>}

          {!loading && !shown.length && (
            <div className="mg-empty">No records under this filter.</div>
          )}

          {shown.map((r) => {
            const late = !r.returnedOn && daysLate(r.dueOn) > 0;
            const done = !!r.returnedOn;
            return (
              <div
                className={`mg-loan-row${late ? ' is-late' : ''}${done ? ' is-done' : ''}`}
                key={r.id}
              >
                <span className="mg-loan-id">#{r.id}</span>
                <span className="mg-loan-book">{r.book}</span>
                <span className="mg-loan-member">{r.member}</span>
                <span className="mg-loan-date">{fmtDate(r.borrowedOn)}</span>
                <span className={`mg-loan-due${late ? ' is-late' : ''}`}>{fmtDate(r.dueOn)}</span>
                <span className={`mg-badge ${late ? 'is-late' : done ? 'is-done' : 'is-open'}`}>
                  {late ? 'Overdue' : done ? 'Returned' : 'Borrowed'}
                </span>
                {done ? (
                  <span className="mg-loan-returned">{fmtShort(r.returnedOn)}</span>
                ) : perms.canReturn ? (
                  <button
                    className={`mg-btn-return${late ? '' : ' is-cool'}`}
                    onClick={() => actions.giveBack(r)}
                  >
                    Return
                  </button>
                ) : (
                  <span />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
