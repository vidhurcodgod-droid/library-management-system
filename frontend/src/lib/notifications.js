import { daysLate } from './format';

// Turns loan records + the local activity log into one feed, newest first.
export function buildFeed({ records, activity, role, username }) {
  const feed = [];

  records.forEach((r) => {
    const late = daysLate(r.dueOn, r.returnedOn);
    const mine = r.member === username;
    const who = mine ? 'You' : r.member;

    if (r.returnedOn) {
      feed.push({
        id: `ret-${r.id}`,
        kind: 'returned',
        title: `${r.book} returned`,
        body: `${who} brought it back${mine ? '' : ' to the desk'}.`,
        at: r.returnedOn,
      });
    } else if (late > 0) {
      feed.push({
        id: `late-${r.id}`,
        kind: 'overdue',
        title: `${r.book} is ${late} ${late === 1 ? 'day' : 'days'} overdue`,
        body: mine ? 'Bring it back to clear your record.' : `${who} has not returned it.`,
        at: r.dueOn,
      });
    } else {
      feed.push({
        id: `bor-${r.id}`,
        kind: 'borrowed',
        title: `${r.book} borrowed`,
        body: role === 'author' && !mine
          ? `${who} took a copy of your title.`
          : `${who} took a copy${r.dueOn ? `, due back ${r.dueOn}` : ''}.`,
        at: r.borrowedOn,
      });
    }
  });

  activity.forEach((e, i) => {
    if (e.kind === 'book') {
      feed.push({
        id: `add-${i}-${e.at}`,
        kind: 'added',
        title: `${e.name} added to the catalog`,
        body: 'Your title is on the shelves and can be borrowed.',
        at: e.at,
      });
    }
    if (e.kind === 'category') {
      feed.push({
        id: `cat-${i}-${e.at}`,
        kind: 'category',
        title: `${e.name} shelf created`,
        body: 'Books can now be filed under it.',
        at: e.at,
      });
    }
  });

  return feed
    .filter((n) => n.at)
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 30);
}

export function countUnread(feed, seenAt) {
  if (!seenAt) return feed.length;
  return feed.filter((n) => new Date(n.at).getTime() > seenAt).length;
}

export function whenText(at) {
  const t = new Date(at).getTime();
  if (Number.isNaN(t)) return '';
  const mins = Math.round((Date.now() - t) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.round(days / 30)}mo ago`;
}
