import { api } from './client';
import { asList, pick } from '../lib/format';

/* ------------------------------------------------------------------
   ENDPOINTS — the only place to edit if your Django routes differ.
   These match the router names in library/urls.py.
   ------------------------------------------------------------------ */
export const ROUTES = {
  token: '/token/',
  register: '/register/',
  me: '/me/',
  books: '/books/',
  authors: '/authors/',
  categories: '/categories/',
  members: '/members/',
  records: '/borrow-records/',
  returnAction: 'return_book/', // @action on BorrowRecordViewSet
};

/* ---------------------------- auth ---------------------------- */

export async function login(identifier, password) {
  // SimpleJWT expects the USERNAME_FIELD. Try username first, then email —
  // covers both the default User and a custom email-login backend.
  try {
    const res = await api.post(ROUTES.token, { username: identifier, password });
    return res.data;
  } catch (error) {
    const status = error.response && error.response.status;
    if (status === 400 || status === 401) {
      const res = await api.post(ROUTES.token, { email: identifier, password });
      return res.data;
    }
    throw error;
  }
}

export async function register({ username, email, password }) {
  // password2 / re_password are sent too: DRF ignores fields the serializer
  // does not declare, and this covers the common confirm-password setups.
  const res = await api.post(ROUTES.register, {
    username,
    email,
    password,
    password2: password,
    re_password: password,
  });
  return res.data;
}

// Who am I? MeView returns id, username, email, is_staff and member_id.
// member_id is what lets a reader borrow for themself — /members/ only ever
// shows a non-staff user their own row, so it can't be searched.
export async function fetchMe() {
  const res = await api.get(ROUTES.me);
  return res.data;
}

/* -------------------------- normalizers -------------------------- */

export function normalizeBook(raw) {
  const total = Number(pick(raw, ['total_copies', 'copies', 'quantity'], 0));
  const available = Number(pick(raw, ['available_copies', 'available'], 0));
  return {
    id: raw.id,
    title: pick(raw, ['title'], 'Untitled'),
    author: pick(raw, ['author_name', 'author.name', 'author'], 'Unknown'),
    category: String(pick(raw, ['category_name', 'category.name', 'category'], 'General')),
    isbn: pick(raw, ['isbn'], '—'),
    available,
    total: total || available,
    raw,
  };
}

export function normalizeMember(raw) {
  return {
    id: raw.id,
    name: pick(raw, ['username', 'user.username', 'name', 'user_name'], 'member'),
    email: pick(raw, ['email', 'user.email'], '—'),
    joined: pick(raw, ['joined_on', 'user.date_joined'], null),
    raw,
  };
}

export function normalizeRecord(raw) {
  const returnedOn = pick(raw, ['return_date', 'returned_on', 'returned_at'], null);
  return {
    id: raw.id,
    book: pick(raw, ['book_title', 'book.title', 'book'], '—'),
    bookId: pick(raw, ['book.id', 'book'], null),
    member: pick(raw, ['member_name', 'member.username', 'member.user.username', 'member'], '—'),
    memberId: pick(raw, ['member.id', 'member'], null),
    borrowedOn: pick(raw, ['borrow_date', 'borrowed_on', 'issued_on'], null),
    dueOn: pick(raw, ['due_date', 'due_on'], null),
    returnedOn: returnedOn || null,
    raw,
  };
}

/* ---------------------------- reads ---------------------------- */

// DRF paginates at PAGE_SIZE, so one request only ever returns the first
// page. Category counts and the availability filter both need the whole
// catalogue, so walk the pages until they run out.
export async function fetchBooks(params = {}, maxPages = 12) {
  const first = await api.get(ROUTES.books, { params });
  let out = asList(first.data);

  if (first.data && first.data.next) {
    for (let page = 2; page <= maxPages; page += 1) {
      const res = await api.get(ROUTES.books, { params: { ...params, page } });
      const batch = asList(res.data);
      out = out.concat(batch);
      if (!res.data.next) break;
    }
  }

  return out.map(normalizeBook);
}

export async function fetchMembers(params = {}) {
  const res = await api.get(ROUTES.members, { params });
  return asList(res.data).map(normalizeMember);
}

export async function fetchRecords(params = {}, maxPages = 12) {
  const first = await api.get(ROUTES.records, { params });
  let out = asList(first.data);

  if (first.data && first.data.next) {
    for (let page = 2; page <= maxPages; page += 1) {
      const res = await api.get(ROUTES.records, { params: { ...params, page } });
      out = out.concat(asList(res.data));
      if (!res.data.next) break;
    }
  }

  return out.map(normalizeRecord);
}

export async function fetchCategories() {
  try {
    const res = await api.get(ROUTES.categories);
    return asList(res.data).map((c) => pick(c, ['name'], String(c)));
  } catch {
    return []; // fall back to categories derived from the books list
  }
}

/* --------------------------- writes --------------------------- */

// BorrowRecordViewSet.create() wants book, member and due_date, checks stock,
// then decrements available_copies itself. All three are required.
export async function borrowBook(bookId, { memberId, dueDate } = {}) {
  const res = await api.post(ROUTES.records, {
    book: bookId,
    member: memberId,
    due_date: dueDate,
  });
  return res.data;
}

export async function createCategory(name) {
  const res = await api.post(ROUTES.categories, { name });
  return res.data;
}

// Flips status to returned, stamps returned_on and gives the copy back.
export async function returnRecord(recordId) {
  const res = await api.post(`${ROUTES.records}${recordId}/${ROUTES.returnAction}`);
  return res.data;
}

// {id, name} pairs for the new-book form's selects.
export async function fetchOptions() {
  const [authors, categories] = await Promise.all([
    api.get(ROUTES.authors).then((r) => asList(r.data)).catch(() => []),
    api.get(ROUTES.categories).then((r) => asList(r.data)).catch(() => []),
  ]);
  const shape = (list) => list.map((o) => ({ id: o.id, name: pick(o, ['name', 'title'], `#${o.id}`) }));
  return { authors: shape(authors), categories: shape(categories) };
}

export async function createBook(payload) {
  const res = await api.post(ROUTES.books, payload);
  return normalizeBook(res.data);
}

export async function deleteBook(bookId) {
  await api.delete(`${ROUTES.books}${bookId}/`);
}
