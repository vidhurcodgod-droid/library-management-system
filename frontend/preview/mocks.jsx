/* Preview-only. Same shape as AuthContext / LibraryContext, backed by
   sample rows instead of Django, so the preview behaves like the console
   will once it is pointed at your API. */

// Stand-ins for the API layer, which the preview does not bundle.
const API_BASE = 'http://127.0.0.1:8000/api';
const ROUTES = {
  token: '/token/', register: '/register/', books: '/books/', authors: '/authors/',
  categories: '/categories/', members: '/members/', records: '/borrow-records/',
  me: '/me/',
};

const AuthContext = createContext(null);
const LibraryContext = createContext(null);

const today = new Date();
const day = (offset) => new Date(today.getTime() + offset * 86400000).toISOString().slice(0, 10);

const BOOKS = [
  { id: 1, title: 'Invisible Cities', author: 'Italo Calvino', category: 'Fiction', isbn: '978-0-15-645380-7', available: 3, total: 5 },
  { id: 2, title: 'The Order of Time', author: 'Carlo Rovelli', category: 'Science', isbn: '978-0-73-521610-3', available: 0, total: 4 },
  { id: 3, title: 'The Silk Roads', author: 'Peter Frankopan', category: 'History', isbn: '978-1-10-194645-7', available: 2, total: 3 },
  { id: 4, title: 'Meditations', author: 'Marcus Aurelius', category: 'Philosophy', isbn: '978-0-14-044933-4', available: 1, total: 4 },
  { id: 5, title: 'Devotions', author: 'Mary Oliver', category: 'Poetry', isbn: '978-0-39-956524-8', available: 4, total: 4 },
  { id: 6, title: 'A Brief History of Time', author: 'Stephen Hawking', category: 'Science', isbn: '978-0-55-317698-8', available: 2, total: 6 },
  { id: 7, title: 'The Hare with Amber Eyes', author: 'Edmund de Waal', category: 'Biography', isbn: '978-0-31-207164-2', available: 1, total: 2 },
  { id: 8, title: 'Bird by Bird', author: 'Anne Lamott', category: 'Reference', isbn: '978-0-38-548001-3', available: 3, total: 3 },
];

const MEMBERS = [
  { id: 11, name: 'a.mehta', email: 'aarav.mehta@mail.com', joined: '2024-02-11' },
  { id: 12, name: 'r.nair', email: 'riya.nair@mail.com', joined: '2025-06-02' },
  { id: 13, name: 'd.kulkarni', email: 'dev.kulkarni@mail.com', joined: '2023-09-19' },
  { id: 14, name: 's.iyer', email: 'sana.iyer@mail.com', joined: '2026-01-08' },
  { id: 15, name: 'p.dsouza', email: 'priya.dsouza@mail.com', joined: '2025-03-27' },
  { id: 16, name: 't.fernandes', email: 'tara.fernandes@mail.com', joined: '2024-11-14' },
];

const RECORDS = [
  { id: 141, book: 'The Order of Time', bookId: 2, member: 'a.mehta', memberId: 11, borrowedOn: day(-23), dueOn: day(-11), returnedOn: null },
  { id: 140, book: 'Invisible Cities', bookId: 1, member: 'r.nair', memberId: 12, borrowedOn: day(-21), dueOn: day(-7), returnedOn: null },
  { id: 139, book: 'Meditations', bookId: 4, member: 'd.kulkarni', memberId: 13, borrowedOn: day(-9), dueOn: day(5), returnedOn: null },
  { id: 138, book: 'The Silk Roads', bookId: 3, member: 'p.dsouza', memberId: 15, borrowedOn: day(-7), dueOn: day(7), returnedOn: null },
  { id: 137, book: 'Devotions', bookId: 5, member: 's.iyer', memberId: 14, borrowedOn: day(-29), dueOn: day(-15), returnedOn: day(-18) },
  { id: 136, book: 'A Brief History of Time', bookId: 6, member: 't.fernandes', memberId: 16, borrowedOn: day(-35), dueOn: day(-21), returnedOn: day(-22) },
  { id: 135, book: 'Bird by Bird', bookId: 8, member: 'a.mehta', memberId: 11, borrowedOn: day(-16), dueOn: day(-2), returnedOn: null },
];

function fetchOptions() {
  return Promise.resolve({
    authors: [{ id: 1, name: 'Italo Calvino' }, { id: 2, name: 'Carlo Rovelli' }, { id: 3, name: 'Mary Oliver' }],
    categories: [{ id: 1, name: 'Fiction' }, { id: 2, name: 'Science' }, { id: 3, name: 'Poetry' }],
  });
}

function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [prefill, setPrefill] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function land(identity) {
    setAccounts((list) => [identity, ...list.filter((a) => a.username !== identity.username)].slice(0, 5));
    setSession(identity);
  }

  function signIn(identifier, password) {
    setError('');
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(identifier.trim())) {
      setError('Enter a valid email address.');
      return Promise.resolve(false);
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return Promise.resolve(false);
    }
    setBusy(true);
    return new Promise((resolve) => {
      setTimeout(() => {
        const id = identifier.trim();
        land({ username: id.split('@')[0], email: id, role: roleFromEmail(id) });
        setBusy(false);
        resolve(true);
      }, 420);
    });
  }

  function signUp({ username, email, password, confirm, role }) {
    setError('');
    if (!username.trim()) { setError('Pick a username.'); return Promise.resolve(false); }
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email.trim())) { setError('Enter a valid email address.'); return Promise.resolve(false); }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return Promise.resolve(false); }
    if (password !== confirm) { setError('The two passwords do not match.'); return Promise.resolve(false); }
    setBusy(true);
    return new Promise((resolve) => {
      setTimeout(() => {
        const picked = roleFromEmail(email) === 'librarian' ? 'librarian' : role;
        land({ username: username.trim(), email: email.trim(), role: picked });
        setBusy(false);
        resolve(true);
      }, 500);
    });
  }

  const role = session ? session.role : 'reader';
  const handle = session ? session.username : '';
  const value = {
    ready: true, busy, error, setError,
    authed: !!session,
    role,
    access: ACCESS[role],
    perms: permissions(role),
    accounts, prefill, setPrefill,
    user: {
      name: handle || 'Guest',
      email: session ? session.email : '',
      memberId: session ? 1 : null,
      label: ACCESS[role].label,
      initials: initials(handle || 'Guest'),
    },
    signIn, signUp,
    signOut: (next) => { setSession(null); setPrefill(next || ''); },
    dropAccount: (u) => setAccounts((list) => list.filter((a) => a.username !== u)),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function useAuth() { return useContext(AuthContext); }

function LibraryProvider({ children }) {
  const { authed, perms, role, user } = useAuth();
  const username = user.name;
  const [books, setBooks] = useState(BOOKS);
  const [records, setRecords] = useState(RECORDS);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);
  const [activity, setActivity] = useState([]);
  const [seenAt, setSeenAt] = useState(0);

  const members = perms.canMembers ? MEMBERS : [];
  const notify = (text, bad) => {
    setToast({ text, bad });
    setTimeout(() => setToast(null), 3200);
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) =>
      [b.title, b.author, b.category, b.isbn].join(' ').toLowerCase().includes(q));
  }, [books, search]);

  const visibleRecords = useMemo(() => {
    if (role === 'librarian') return records;
    if (role === 'author') {
      const mineIds = new Set(activity.filter((e) => e.kind === 'book').map((e) => String(e.bookId)));
      const myTitles = new Set(books.filter((b) => mineIds.has(String(b.id))).map((b) => b.title));
      // Demo: an author also sees loans on the first two shelf titles.
      books.slice(0, 2).forEach((b) => myTitles.add(b.title));
      return records.filter((r) => myTitles.has(r.book) || r.member === username);
    }
    return records.filter((r) => r.member === username || r.member === 'you');
  }, [records, books, role, username, activity]);

  const feed = useMemo(
    () => buildFeed({ records: visibleRecords, activity, role, username }),
    [visibleRecords, activity, role, username],
  );
  const unread = countUnread(feed, seenAt);
  const seeAll = () => setSeenAt(Date.now());

  const stats = useMemo(() => {
    const open = records.filter((r) => !r.returnedOn);
    const overdue = open.filter((r) => daysLate(r.dueOn) > 0);
    const totalCopies = books.reduce((s, b) => s + b.total, 0);
    const freeCopies = books.reduce((s, b) => s + b.available, 0);
    return {
      titles: books.length,
      onLoan: open.length,
      members: members.length,
      overdue: overdue.length,
      circulation: Math.round(((totalCopies - freeCopies) / totalCopies) * 100),
      zeroStock: books.filter((b) => b.available === 0).length,
      overdueRecords: overdue,
    };
  }, [books, records, members.length]);

  const byCategory = useMemo(() => {
    const map = new Map();
    books.forEach((b) => map.set(b.category, (map.get(b.category) || 0) + 1));
    return [...map.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
  }, [books]);

  const weekly = [44, 58, 51, 67, 62, 74, 70, 83, 76, 91, 86, 100];

  const actions = {
    refresh: () => {},
    borrow(book, options = {}) {
      if (book.available <= 0) return Promise.resolve(false);
      const who = options.memberId
        ? (MEMBERS.find((m) => m.id === Number(options.memberId)) || {}).name || 'member'
        : 'you';
      setBooks((list) => list.map((b) => (b.id === book.id ? { ...b, available: b.available - 1 } : b)));
      setRecords((list) => [{
        id: Math.max(...list.map((r) => r.id)) + 1,
        book: book.title, bookId: book.id,
        member: who, memberId: options.memberId || 0,
        borrowedOn: day(0), dueOn: options.dueDate || day(14), returnedOn: null,
      }, ...list]);
      notify(`Borrowed ${book.title}.`);
      return Promise.resolve(true);
    },
    giveBack(record) {
      setRecords((list) => list.map((r) => (r.id === record.id ? { ...r, returnedOn: day(0) } : r)));
      setBooks((list) => list.map((b) => (b.id === record.bookId ? { ...b, available: b.available + 1 } : b)));
      notify(`Returned ${record.book}.`);
    },
    addBook(payload) {
      const id = Math.max(...books.map((b) => b.id)) + 1;
      setActivity((list) => [{ kind: 'book', name: payload.title, bookId: id, at: new Date().toISOString() }, ...list]);
      setBooks((list) => [{
        id,
        title: payload.title,
        author: 'New author',
        category: 'Fiction',
        isbn: payload.isbn || '—',
        available: payload.total_copies,
        total: payload.total_copies,
      }, ...list]);
      notify('Book added to the catalog.');
      return Promise.resolve(true);
    },
    addCategory(name) {
      setActivity((list) => [{ kind: 'category', name, at: new Date().toISOString() }, ...list]);
      notify(`Added the ${name} shelf.`);
      return Promise.resolve({ id: Math.floor(Math.random() * 900) + 100, name });
    },
    exportCsv() { notify('Catalog exported.'); },
  };

  const value = {
    loading: false, error: '', toast, notify,
    books: visible, members, records,
    visibleRecords, feed, unread, seeAll, activity,
    categories: byCategory.map((c) => c.name),
    stats, byCategory, weekly,
    search, setSearch, actions,
  };
  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

function useLibrary() { return useContext(LibraryContext); }
