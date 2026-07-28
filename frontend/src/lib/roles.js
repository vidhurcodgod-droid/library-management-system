// Role model — reader / author / librarian.
//
// IMPORTANT: this decides what the UI OFFERS, not what the server ALLOWS.
// Django is still the authority: IsStaffOrReadOnly rejects anything a
// non-staff user should not be doing, whatever this file says.

export function roleFromEmail(email) {
  const e = (email || '').toLowerCase();
  if (/@lib\.|librarian|@staff\./.test(e)) return 'librarian';
  if (/@authors\.|author|writer/.test(e)) return 'author';
  return 'reader';
}

export const ROLE_CHOICES = [
  { key: 'reader', label: 'Reader', note: 'Browse the shelves and borrow titles.' },
  { key: 'author', label: 'Author', note: 'Everything a reader can do, plus adding titles and categories.' },
];

export const ACCESS = {
  reader: {
    tag: 'Reader access',
    note: 'Browse the catalogue and track your own borrowings. Records, member data and cataloguing are read-only.',
    label: 'Reader · Member',
  },
  author: {
    tag: 'Author access',
    note: 'Add titles and categories to the catalogue. Member accounts and returns stay with the librarians.',
    label: 'Author · Contributor',
  },
  librarian: {
    tag: 'Librarian access',
    note: 'Full control: add or remove titles, issue and process returns, and manage member and author accounts.',
    label: 'Librarian · Staff',
  },
};

export function permissions(role) {
  return {
    canBorrow: true,
    canAddBook: role !== 'reader',
    canAddCategory: role !== 'reader',
    canIssueToOthers: role === 'librarian',
    canReturn: role === 'librarian',
    canMembers: role === 'librarian',
    canExport: role === 'librarian',
  };
}

/* ---- remembered accounts, for the switch-user menu ---- */

const ACCOUNTS_KEY = 'marginalia.accounts';

export function readAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function rememberAccount(account) {
  const list = readAccounts().filter((a) => a.username !== account.username);
  list.unshift(account);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list.slice(0, 5)));
  return list.slice(0, 5);
}

export function forgetAccount(username) {
  const list = readAccounts().filter((a) => a.username !== username);
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  return list;
}
