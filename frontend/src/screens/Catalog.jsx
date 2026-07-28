import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { coverIndex, num } from '../lib/format';

const PILL_TINTS = ['', ' is-cool', ' is-warm'];

export default function Catalog({ onIssue }) {
  const { perms } = useAuth();
  const { books, byCategory, search, actions, loading } = useLibrary();
  const [category, setCategory] = useState('All');
  const [freeOnly, setFreeOnly] = useState(false);

  const shown = useMemo(() => {
    let list = books;
    if (category !== 'All') list = list.filter((b) => b.category === category);
    if (freeOnly) list = list.filter((b) => b.available > 0);
    return list;
  }, [books, category, freeOnly]);

  // Librarians pick a member and a due date at the desk; readers borrow for
  // themselves right here.
  function borrow(book) {
    if (perms.canIssueToOthers) onIssue(book);
    else actions.borrow(book);
  }

  return (
    <section className="mg-screen">
      <div className="mg-page-head is-row">
        <div><h1 className="mg-h1">Catalog</h1></div>
        <div className="mg-count">
          Showing <strong>{num(shown.length)}</strong> of {num(books.length)} titles
          {search ? ` matching “${search}”` : ''}
        </div>
      </div>
      <div className="mg-rule" />

      <div className="mg-filters">
        <button
          className={`mg-pill${category === 'All' && !freeOnly ? ' is-active' : ''}`}
          onClick={() => { setCategory('All'); setFreeOnly(false); }}
        >
          All
        </button>
        {byCategory.slice(0, 6).map((c, i) => (
          <button
            key={c.name}
            className={`mg-pill${PILL_TINTS[i % 3]}${category === c.name ? ' is-active' : ''}`}
            onClick={() => setCategory(c.name)}
          >
            {c.name} <span className="mg-pill-n">{c.count}</span>
          </button>
        ))}
        <button
          className={`mg-pill is-plain${freeOnly ? ' is-active' : ''}`}
          onClick={() => setFreeOnly((v) => !v)}
        >
          Available only
        </button>
      </div>

      {loading && <div className="mg-empty">Pulling the shelves from /api/books/…</div>}

      {!loading && !shown.length && (
        <div className="mg-empty">
          {freeOnly
            ? 'Every title on this shelf is out on loan.'
            : `Nothing on these shelves yet. ${perms.canAddBook ? 'Add a title with + New book.' : 'Try another category or clear the search.'}`}
        </div>
      )}

      <div className="mg-grid-4">
        {shown.map((b) => {
          const out = b.available <= 0;
          return (
            <article className="mg-card" key={b.id}>
              <div className={`mg-cover c${coverIndex(b.id ?? b.title)}`}>
                <span className="mg-cover-cat">{String(b.category).toUpperCase()}</span>
                <span className="mg-cover-title">{b.title}</span>
              </div>
              <div className="mg-card-body">
                <div className="mg-card-title">{b.title}</div>
                <div className="mg-card-author">{b.author}</div>
                <div className="mg-card-isbn">{b.isbn}</div>
                <div className="mg-card-foot">
                  <span className={`mg-stock${out ? ' is-out' : ''}`}>{b.available} / {b.total} free</span>
                  <button
                    className={`mg-cta${out ? ' is-muted' : ''}`}
                    style={{ border: 0, background: 'transparent', cursor: out ? 'default' : 'pointer', fontFamily: 'Archivo, sans-serif' }}
                    disabled={out}
                    onClick={() => borrow(b)}
                  >
                    {out ? 'Waitlist →' : 'Borrow →'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
