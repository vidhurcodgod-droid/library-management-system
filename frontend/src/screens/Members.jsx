import { useMemo } from 'react';
import { useLibrary } from '../context/LibraryContext';
import { initials, daysLate } from '../lib/format';

const TINTS = ['t-red', 't-blue', 't-orange'];

export default function Members() {
  const { members, records, loading } = useLibrary();

  const rows = useMemo(
    () =>
      members.map((m) => {
        const mine = records.filter(
          (r) => String(r.memberId) === String(m.id) || r.member === m.name,
        );
        const open = mine.filter((r) => !r.returnedOn);
        return {
          ...m,
          onLoan: open.length,
          overdue: open.filter((r) => daysLate(r.dueOn) > 0).length,
          year: m.joined ? new Date(m.joined).getFullYear() : '—',
        };
      }),
    [members, records],
  );

  return (
    <section className="mg-screen">
      <div className="mg-page-head">
        <h1 className="mg-h1">Members</h1>
      </div>
      <div className="mg-rule" />

      {loading && <div className="mg-empty">Reading /api/members/…</div>}
      {!loading && !rows.length && (
        <div className="mg-empty">No members registered yet. Anyone who signs up through /api/register/ appears here.</div>
      )}

      <div className="mg-grid-3">
        {rows.map((m, i) => (
          <div className={`mg-member ${TINTS[i % 3]}`} key={m.id}>
            <div className="mg-member-top">
              <div className={`mg-member-av a${i % 6}`}>{initials(m.name)}</div>
              <div>
                <div className="mg-member-name">{m.name}</div>
                <div className="mg-member-mail">{m.email}</div>
              </div>
            </div>
            <div className="mg-member-stats">
              <div>
                <div className="mg-member-stat-l is-blue">On loan</div>
                <div className="mg-member-stat-v">{m.onLoan}</div>
              </div>
              <div>
                <div className="mg-member-stat-l">Overdue</div>
                <div className={`mg-member-stat-v${m.overdue ? ' is-red' : ''}`}>{m.overdue}</div>
              </div>
              <div>
                <div className="mg-member-stat-l">Joined</div>
                <div className="mg-member-stat-v">{m.year}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mg-band">
        <h2>Registering a user creates their Member profile automatically.</h2>
        <button onClick={() => window.open('/api/register/', '_blank')}>Add member manually</button>
      </div>
    </section>
  );
}
