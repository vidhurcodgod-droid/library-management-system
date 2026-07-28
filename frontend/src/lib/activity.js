// A small local log of what THIS account did — books and categories it added —
// plus the "last time notifications were opened" marker.
//
// It lives in localStorage because the API has no activity endpoint. Anything
// the server already knows (loans, returns, due dates) is read from the API
// instead; this only covers the gaps.

const key = (username, suffix) => `marginalia.${suffix}.${username || 'guest'}`;

function read(k, fallback) {
  try {
    const raw = JSON.parse(localStorage.getItem(k) || 'null');
    return raw === null ? fallback : raw;
  } catch {
    return fallback;
  }
}

export function readActivity(username) {
  return read(key(username, 'activity'), []);
}

export function logActivity(username, entry) {
  const list = readActivity(username);
  const next = [{ ...entry, at: new Date().toISOString() }, ...list].slice(0, 60);
  localStorage.setItem(key(username, 'activity'), JSON.stringify(next));
  return next;
}

export function readSeen(username) {
  return read(key(username, 'seen'), 0);
}

export function markSeen(username) {
  const now = Date.now();
  localStorage.setItem(key(username, 'seen'), JSON.stringify(now));
  return now;
}

// Book ids this account added — used to work out which loans an author
// should be able to see.
export function myBookIds(username) {
  return readActivity(username)
    .filter((e) => e.kind === 'book' && e.bookId)
    .map((e) => e.bookId);
}
