import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { num, daysLate } from '../lib/format';

const CAT_TINTS = ['t-red', 't-blue', 't-orange'];
const SLIDE_MS = 7200;

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

export default function Dashboard() {
  const { access, perms } = useAuth();
  const { stats, byCategory, weekly, actions, loading } = useLibrary();
  const [slide, setSlide] = useState(0);
  const [filled, setFilled] = useState(false);
  const [held, setHeld] = useState(false);

  const slides = useMemo(() => {
    const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long' });
    return [
      {
        kicker: today,
        lead: `${plural(stats.overdue, 'book is', 'books are')}`,
        em: 'overdue',
        tail: 'this morning.',
        body: `Circulation is running at ${stats.circulation}% of total stock. ${plural(stats.zeroStock, 'title has', 'titles have')} dropped to zero available copies and should be flagged for reorder.`,
      },
      {
        kicker: 'Acquisitions',
        lead: `${plural(stats.titles, 'title sits', 'titles sit')}`,
        em: 'on the shelves',
        tail: 'right now.',
        body: `They span ${plural(byCategory.length, 'category', 'categories')}. Every copy is tracked against its available_copies field, so the count moves the moment a loan is issued or returned.`,
      },
      {
        kicker: 'Circulation',
        lead: `${plural(stats.onLoan, 'copy is', 'copies are')}`,
        em: 'out on loan',
        tail: 'today.',
        body: `Returning a record restores one available copy on the parent title. ${perms.canReturn ? 'You can process returns straight from the rows below.' : 'Ask a librarian at the desk to process a return.'}`,
      },
    ];
  }, [stats, byCategory.length, perms.canReturn]);

  // Advance the hero, unless the reader is hovering it.
  useEffect(() => {
    setFilled(false);
    const paint = setTimeout(() => setFilled(true), 60);
    if (held) return () => clearTimeout(paint);
    const next = setTimeout(() => setSlide((s) => (s + 1) % slides.length), SLIDE_MS);
    return () => { clearTimeout(paint); clearTimeout(next); };
  }, [slide, held, slides.length]);

  const hero = slides[slide];

  return (
    <section className="mg-screen">
      <div
        className={`mg-hero${held ? ' is-held' : ''}`}
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
      >
        <div className="mg-hero-kicker">{hero.kicker}</div>
        <h1>{hero.lead} <em className="mg-serif">{hero.em}</em> {hero.tail}</h1>
        <p>{hero.body}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, marginTop: 30, maxWidth: 780 }}>
          <span className="mg-access-tag">{access.tag}</span>
        </div>
        <p className="mg-access-note">{access.note}</p>

        <div className="mg-dots">
          {slides.map((s, i) => (
            <button
              key={s.kicker}
              className="mg-dot-track"
              title={`Slide ${i + 1}`}
              onClick={() => setSlide(i)}
            >
              <div
                className="mg-dot-fill"
                style={{
                  width: i < slide ? '100%' : i === slide ? (filled ? '100%' : '0%') : '0%',
                  transition: i === slide && filled ? 'width 7100ms linear' : 'width 220ms ease',
                }}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="mg-rule" />

      <div className="mg-stats">
        <div className="mg-stat">
          <div className="mg-stat-label">Total titles</div>
          <div className="mg-stat-value">{loading ? '—' : num(stats.titles)}</div>
          <div className="mg-stat-note">catalogued in /api/books/</div>
        </div>
        <div className="mg-stat">
          <div className="mg-stat-label">On loan</div>
          <div className="mg-stat-value">{loading ? '—' : num(stats.onLoan)}</div>
          <div className="mg-stat-note">records without a return date</div>
        </div>
        <div className="mg-stat">
          <div className="mg-stat-label">Active members</div>
          <div className="mg-stat-value">{perms.canMembers ? (loading ? '—' : num(stats.members)) : '—'}</div>
          <div className="mg-stat-note">{perms.canMembers ? 'registered at the desk' : 'librarians only'}</div>
        </div>
        <div className="mg-stat is-alert">
          <div className="mg-stat-label">Overdue</div>
          <div className="mg-stat-value">{loading ? '—' : num(stats.overdue)}</div>
          <div className="mg-stat-note">due_date before today</div>
        </div>
      </div>

      <div className="mg-rule" />

      <div className="mg-split">
        <div className="mg-panel-l">
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 30 }}>
            <h2 className="mg-h2">Circulation, last 12 weeks</h2>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--muted)' }}>Loans / week</span>
          </div>
          <div className="mg-chart">
            {weekly.map((h, i) => (
              <div
                key={i}
                className={`mg-bar${i === weekly.length - 1 ? ' is-now' : ''}`}
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
          <div className="mg-axis"><span>12 WEEKS AGO</span><span>6 WEEKS AGO</span><span>THIS WEEK</span></div>
        </div>

        <div className="mg-panel-r">
          <h2 className="mg-h2" style={{ marginBottom: 24 }}>By category</h2>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {byCategory.slice(0, 6).map((c, i) => (
              <div className={`mg-cat-row ${CAT_TINTS[i % 3]}`} key={c.name}>
                <span className="mg-cat-name">{c.name}</span>
                <span className="mg-cat-count">{num(c.count)}</span>
              </div>
            ))}
            {!byCategory.length && <div className="mg-cat-name" style={{ color: 'var(--muted)' }}>No categories yet.</div>}
          </div>
        </div>
      </div>

      <div className="mg-rule" />

      <div className="mg-overdue">
        <h2 className="mg-h2" style={{ marginBottom: 22 }}>Overdue right now</h2>
        <div className="mg-overdue-head">
          <span>Title</span><span>Member</span><span>Due</span><span>Action</span>
        </div>
        <div className="mg-rule-left" />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {stats.overdueRecords.map((r) => (
            <div className="mg-overdue-row" key={r.id}>
              <span className="mg-t-title">{r.book}</span>
              <span className="mg-t-member">{r.member}</span>
              <span className="mg-t-late">{daysLate(r.dueOn)} days late</span>
              {perms.canReturn && (
                <button className="mg-btn-return" onClick={() => actions.giveBack(r)}>Return</button>
              )}
            </div>
          ))}
          {!stats.overdueRecords.length && (
            <div className="mg-overdue-row" style={{ gridTemplateColumns: '1fr' }}>
              <span className="mg-t-member">Nothing is overdue. The shelves are square.</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
