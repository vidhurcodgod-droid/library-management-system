// Small pure helpers. Everything the screens need to turn Django payloads
// into the shapes the Marginalia design expects.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fmtDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtShort(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]}`;
}

export function num(n) {
  return Number(n || 0).toLocaleString('en-US');
}

export function daysLate(due, returned) {
  if (!due || returned) return 0;
  const d = new Date(due);
  if (Number.isNaN(d.getTime())) return 0;
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  return diff > 0 ? diff : 0;
}

export function initials(name) {
  const parts = String(name || '?').replace(/[._-]+/g, ' ').trim().split(/\s+/);
  const letters = parts.slice(0, 2).map((p) => p[0] || '').join('');
  return (letters || '?').toUpperCase();
}

// The design ships four cover treatments; pick one deterministically so a
// title always keeps the same cover between renders.
export function coverIndex(seed) {
  const s = String(seed ?? '');
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 4;
  return h;
}

// Django REST returns either a bare list or {count, results: [...]}.
export function asList(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.results)) return payload.results;
  return [];
}

// Field names differ a little between projects; read the first one present.
export function pick(obj, keys, fallback = '') {
  for (const k of keys) {
    const v = k.split('.').reduce((acc, part) => (acc == null ? acc : acc[part]), obj);
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return fallback;
}
