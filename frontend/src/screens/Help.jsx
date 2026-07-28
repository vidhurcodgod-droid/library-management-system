import { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { API_BASE } from '../api/client';
import { ROUTES } from '../api/library';

const TOPICS = ['All', 'Getting around', 'Roles', 'API', 'When it breaks'];

const API_ROWS = [
  ['GET', ROUTES.books, 'Every title. The catalog and the borrow shelf read this.', 'cool'],
  ['POST', ROUTES.books, 'Adds a title. Authors and librarians only.', 'warm'],
  ['GET', ROUTES.categories, 'Shelves. Fills the filter pills and the book form dropdown.', 'cool'],
  ['POST', ROUTES.categories, 'Creates a shelf, from inside the book form.', 'warm'],
  ['GET', ROUTES.records, 'Loans. Drives records, notifications and every stat.', 'cool'],
  ['POST', ROUTES.records, 'Issues a loan from the borrow desk.', 'warm'],
  ['GET', ROUTES.members, 'Members. Non-staff only ever see their own row.', 'cool'],
  ['GET', ROUTES.me, 'Who is signed in. Decides the role and supplies member_id.', 'cool'],
  ['POST', ROUTES.token, 'Swaps username and password for a JWT pair.', 'warm'],
  ['POST', ROUTES.register, 'Creates an account from the sign-up tab.', 'warm'],
];

const SCREENS = [
  ['01', 'Dashboard', 'Counts, the twelve-week circulation chart, shelf totals and everything overdue right now. The hero rotates through three readings of the same data.'],
  ['02', 'Catalog', 'Every title as a card. Filter by shelf or availability, search from the header. Borrow issues immediately for a reader; a librarian is sent to the desk to pick the member.'],
  ['03', 'Borrow', 'The issuing desk. Pick a title, set the return date, issue. One available copy comes off the title the moment it saves.'],
  ['04', 'Borrow records', 'Loans with their dates and status. Filter by borrowed, returned or overdue. Librarians process returns from here.'],
  ['05', 'Members', 'Librarians only. Each member with their live loan and overdue counts.'],
];

const TROUBLE = [
  ['403 when adding a book or category',
   'The account is not staff and is not in the authors group. IsStaffOrReadOnly allows writes to staff alone — swap in IsContributorOrReadOnly from the README to let authors write.'],
  ['Borrow says no member profile is linked',
   '/api/me/ returned member_id: null, so the account has a User but no Member row. Registering through /api/register/ creates one; a superuser made with createsuperuser does not have one until you add it.'],
  ['The return button does nothing',
   'It posts to /borrow-records/<id>/return_book/. If you rename that action, change ROUTES.returnAction in src/api/library.js to match.'],
  ['Cards are blank or say Unknown',
   'Serializer field names differ from what normalizeBook expects. Open a book in the browsable API and add your names to the pick() lists in src/api/library.js.'],
  ['Everything 401s after a while',
   'The access token expired and the refresh failed. Sign in again; if it keeps happening, check that /api/token/refresh/ is routed.'],
  ['CORS error in the console',
   'Vite is on a port your backend does not allow. It prints its port on startup — add that origin to CORS_ALLOWED_ORIGINS.'],
];

export default function Help() {
  const { role, perms } = useAuth();
  const { books, records } = useLibrary();
  const [topic, setTopic] = useState('All');

  const show = (name) => topic === 'All' || topic === name;

  const health = useMemo(() => ([
    ['Server', API_BASE],
    ['Titles loaded', books.length],
    ['Records loaded', records.length],
    ['Signed in as', role],
  ]), [books.length, records.length, role]);

  return (
    <section className="mg-screen">
      <div className="mg-page-head">
        <h1 className="mg-h1">Help &amp; docs</h1>
        <p className="mg-page-sub">
          How this console works, what each screen touches on the API, and what to do when
          something comes back red.
        </p>
      </div>
      <div className="mg-rule" />

      <div className="mg-filters">
        {TOPICS.map((t) => (
          <button key={t} className={`mg-pill is-cool${topic === t ? ' is-active' : ''}`} onClick={() => setTopic(t)}>
            {t}
          </button>
        ))}
      </div>

      {show('Getting around') && (
        <>
          <div className="mg-docs">
            <h2 className="mg-h2" style={{ marginBottom: 22 }}>The five screens</h2>
            {SCREENS.map(([num, name, text]) => (
              <div className="mg-doc-row" key={num}>
                <span className="mg-doc-num">{num}</span>
                <span>
                  <b>{name}</b>
                  <i>{text}</i>
                </span>
              </div>
            ))}

            <h2 className="mg-h2" style={{ margin: '38px 0 20px 0' }}>Two things worth knowing</h2>
            <div className="mg-doc-note">
              <b>Adding a shelf happens inside the book form.</b>
              <i>
                The category dropdown ends with <em>+ New category…</em>. Pick it when none of the
                existing shelves fit, name it, and it is created first — the book is then filed
                under the id that comes back. If the shelf fails to save, the book is not created,
                so you never get a half-written record.
              </i>
            </div>
            <div className="mg-doc-note">
              <b>The bell reads your loans, it does not store them.</b>
              <i>
                Borrowed, returned and overdue entries are derived from the records you are allowed
                to see, so they stay true after a refresh. Only "you added X" is kept locally, per
                browser, because the API has no activity endpoint.
              </i>
            </div>
          </div>
          <div className="mg-rule" />
        </>
      )}

      {show('Roles') && (
        <>
          <div className="mg-docs">
            <h2 className="mg-h2" style={{ marginBottom: 8 }}>What each role gets</h2>
            <p className="mg-page-sub" style={{ marginBottom: 22 }}>
              You are signed in as a <strong>{role}</strong>. Ticks are what this account may do.
            </p>

            <div className="mg-rolegrid">
              <div className="mg-rolehead"><span /><span>Reader</span><span>Author</span><span>Librarian</span></div>
              {[
                ['Browse and search', true, true, true],
                ['Borrow a title', true, true, true],
                ['See their own loans', true, true, true],
                ['See loans on their titles', false, true, true],
                ['See every loan', false, false, true],
                ['Add books and shelves', false, true, true],
                ['Process returns', false, false, true],
                ['Members and CSV export', false, false, true],
              ].map(([label, r, a, l]) => (
                <div className="mg-rolerow" key={label}>
                  <span>{label}</span>
                  <span className={r ? 'is-yes' : 'is-no'}>{r ? '✓' : '—'}</span>
                  <span className={a ? 'is-yes' : 'is-no'}>{a ? '✓' : '—'}</span>
                  <span className={l ? 'is-yes' : 'is-no'}>{l ? '✓' : '—'}</span>
                </div>
              ))}
            </div>

            <div className="mg-doc-note" style={{ marginTop: 26 }}>
              <b>Where the role actually comes from.</b>
              <i>
                /api/me/ decides it. If the server sends a role field that wins outright;
                otherwise is_staff means librarian, and failing that the choice made at sign-up
                or the email pattern applies. That decides what the interface offers; Django
                decides what actually succeeds.
              </i>
            </div>
          </div>
          <div className="mg-rule" />
        </>
      )}

      {show('API') && (
        <>
          <div className="mg-docs">
            <h2 className="mg-h2" style={{ marginBottom: 8 }}>Every call this console makes</h2>
            <p className="mg-page-sub" style={{ marginBottom: 22 }}>
              Base URL is <code className="mg-code">{API_BASE}</code>, set by VITE_API_BASE in .env.
              The paths live in one object, ROUTES, at the top of src/api/library.js.
            </p>

            {API_ROWS.map(([method, path, text, tone]) => (
              <div className="mg-api-row" key={`${method}${path}`}>
                <span className={`mg-verb is-${tone}`}>{method}</span>
                <code className="mg-code">{path}</code>
                <span className="mg-api-note">{text}</span>
              </div>
            ))}

            <h2 className="mg-h2" style={{ margin: '38px 0 18px 0' }}>Right now</h2>
            <div className="mg-healthgrid">
              {health.map(([label, value]) => (
                <div key={label}>
                  <div className="mg-member-stat-l is-blue">{label}</div>
                  <div className="mg-health-v">{String(value)}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="mg-rule" />
        </>
      )}

      {show('When it breaks') && (
        <div className="mg-docs" style={{ paddingBottom: 80 }}>
          <h2 className="mg-h2" style={{ marginBottom: 22 }}>When it breaks</h2>
          {TROUBLE.map(([title, fix]) => (
            <div className="mg-doc-note is-warn" key={title}>
              <b>{title}</b>
              <i>{fix}</i>
            </div>
          ))}
          {!perms.canAddBook && (
            <p className="mg-page-sub" style={{ marginTop: 20 }}>
              Some of these only apply to accounts that can write to the catalog.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
