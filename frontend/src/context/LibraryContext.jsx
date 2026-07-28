import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  fetchBooks,
  fetchMembers,
  fetchRecords,
  fetchCategories,
  borrowBook,
  returnRecord,
  createBook,
  createCategory,
} from '../api/library';
import { apiMessage } from '../api/client';
import { daysLate } from '../lib/format';
import { readActivity, logActivity, myBookIds, readSeen, markSeen } from '../lib/activity';
import { buildFeed, countUnread } from '../lib/notifications';
import { useAuth } from './AuthContext';

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const { authed, perms, role, user } = useAuth();
  const username = user.name;
  const myMemberId = user.memberId;
  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [records, setRecords] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null); // { text, bad }
  const [search, setSearch] = useState('');
  const [activity, setActivity] = useState(() => readActivity(username));
  const [seenAt, setSeenAt] = useState(() => readSeen(username));

  useEffect(() => {
    setActivity(readActivity(username));
    setSeenAt(readSeen(username));
  }, [username]);

  const notify = useCallback((text, bad = false) => {
    setToast({ text, bad });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const load = useCallback(async () => {
    if (!authed) return;
    setLoading(true);
    setError('');
    try {
      const [bookList, recordList, categoryList] = await Promise.all([
        fetchBooks(),
        fetchRecords().catch(() => []),
        fetchCategories(),
      ]);
      setBooks(bookList);
      setRecords(recordList);
      setCategories(categoryList);
      if (perms.canMembers) {
        setMembers(await fetchMembers().catch(() => []));
      } else {
        setMembers([]);
      }
    } catch (err) {
      setError(apiMessage(err, 'The library server did not respond.'));
    } finally {
      setLoading(false);
    }
  }, [authed, perms.canMembers]);

  useEffect(() => {
    load();
  }, [load]);

  // Server-side search when the box has something in it (django-filter).
  useEffect(() => {
    if (!authed) return undefined;
    const term = search.trim();
    const timer = setTimeout(() => {
      fetchBooks(term ? { search: term } : {})
        .then(setBooks)
        .catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [search, authed]);

  // What each role is allowed to look at. The server should filter its own
  // queryset too (see README) — this keeps the UI honest either way.
  const visibleRecords = useMemo(() => {
    if (role === 'librarian') return records;
    if (role === 'author') {
      const mine = new Set(myBookIds(username).map(String));
      const myTitles = new Set(
        books.filter((b) => mine.has(String(b.id)) || b.author === username).map((b) => b.title),
      );
      return records.filter((r) => myTitles.has(r.book) || r.member === username);
    }
    return records.filter((r) => r.member === username);
  }, [records, books, role, username]);

  const feed = useMemo(
    () => buildFeed({ records: visibleRecords, activity, role, username }),
    [visibleRecords, activity, role, username],
  );
  const unread = countUnread(feed, seenAt);

  const seeAll = useCallback(() => setSeenAt(markSeen(username)), [username]);

  const stats = useMemo(() => {
    const open = records.filter((r) => !r.returnedOn);
    const overdue = open.filter((r) => daysLate(r.dueOn) > 0);
    const totalCopies = books.reduce((sum, b) => sum + (b.total || 0), 0);
    const freeCopies = books.reduce((sum, b) => sum + (b.available || 0), 0);
    return {
      titles: books.length,
      onLoan: open.length,
      members: members.length,
      overdue: overdue.length,
      circulation: totalCopies ? Math.round(((totalCopies - freeCopies) / totalCopies) * 100) : 0,
      zeroStock: books.filter((b) => b.available === 0).length,
      overdueRecords: overdue,
    };
  }, [books, records, members]);

  const byCategory = useMemo(() => {
    const map = new Map();
    books.forEach((b) => map.set(b.category, (map.get(b.category) || 0) + 1));
    return [...map.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
  }, [books]);

  // Loans per week for the last 12 weeks, straight off borrow_date.
  const weekly = useMemo(() => {
    const buckets = new Array(12).fill(0);
    const now = Date.now();
    records.forEach((r) => {
      if (!r.borrowedOn) return;
      const t = new Date(r.borrowedOn).getTime();
      if (Number.isNaN(t)) return;
      const weeksAgo = Math.floor((now - t) / (7 * 86400000));
      if (weeksAgo >= 0 && weeksAgo < 12) buckets[11 - weeksAgo] += 1;
    });
    const peak = Math.max(...buckets, 1);
    return buckets.map((v) => Math.max(8, Math.round((v / peak) * 100)));
  }, [records]);

  const actions = useMemo(
    () => ({
      refresh: load,
      async borrow(book, options = {}) {
        // create() requires all three. A reader has no member picker, so
        // their own member_id from /api/me/ fills in, and an unset date
        // defaults to a fortnight out.
        const memberId = options.memberId || myMemberId;
        if (!memberId) {
          notify('No member profile is linked to this account.', true);
          return false;
        }
        const dueDate = options.dueDate
          || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
        try {
          await borrowBook(book.id, { memberId, dueDate });
          notify(`Borrowed ${book.title}.`);
          load();
          return true;
        } catch (err) {
          notify(apiMessage(err, 'That copy could not be issued.'), true);
          return false;
        }
      },
      async giveBack(record) {
        try {
          await returnRecord(record.id);
          notify(`Returned ${record.book}.`);
          load();
          return true;
        } catch (err) {
          notify(apiMessage(err, 'The return did not go through.'), true);
          return false;
        }
      },
      async addCategory(name) {
        try {
          const saved = await createCategory(name);
          setActivity(logActivity(username, { kind: 'category', name }));
          notify(`Added the ${name} shelf.`);
          load();
          return saved || { id: null };
        } catch (err) {
          notify(apiMessage(err, 'The category was not saved.'), true);
          return false;
        }
      },
      async addBook(payload) {
        try {
          const saved = await createBook(payload);
          setActivity(logActivity(username, { kind: 'book', name: payload.title, bookId: saved.id }));
          notify('Book added to the catalog.');
          load();
          return true;
        } catch (err) {
          notify(apiMessage(err, 'The book was not saved.'), true);
          return false;
        }
      },
      exportCsv() {
        const head = ['id', 'title', 'author', 'category', 'isbn', 'available', 'total'];
        const rows = books.map((b) => head.map((k) => `"${String(b[k] ?? '').replace(/"/g, '""')}"`).join(','));
        const blob = new Blob([[head.join(','), ...rows].join('\n')], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'marginalia-catalog.csv';
        a.click();
        URL.revokeObjectURL(url);
        notify('Catalog exported.');
      },
    }),
    [books, load, notify, username, myMemberId],
  );

  const value = useMemo(
    () => ({
      loading, error, toast, notify,
      books, members, records,
      visibleRecords, feed, unread, seeAll, activity,
      // Ordered by how many books are actually on each shelf. The raw
      // /categories/ list is alphabetical and includes empty shelves,
      // which put "Adultery" in front of "Fiction" and led nowhere.
      categories: byCategory.map((c) => c.name),
      allCategories: categories,
      stats, byCategory, weekly,
      search, setSearch,
      actions,
    }),
    [loading, error, toast, notify, books, members, records, visibleRecords, feed, unread,
      seeAll, activity, categories, stats, byCategory, weekly, search, actions],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used inside <LibraryProvider>');
  return ctx;
}
