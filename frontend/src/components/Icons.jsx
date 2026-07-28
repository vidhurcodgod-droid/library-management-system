// All icons are 24-grid, square caps, stroke-width 2 — as in the design.
const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'square',
  viewBox: '0 0 24 24',
};

export function IconDashboard({ size = 19 }) {
  return (
    <svg width={size} height={size} {...base}>
      <rect x="3" y="3" width="7" height="9" /><rect x="14" y="3" width="7" height="5" />
      <rect x="14" y="12" width="7" height="9" /><rect x="3" y="16" width="7" height="5" />
    </svg>
  );
}

export function IconCatalog({ size = 19 }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M4 19.5V4.5A2 2 0 0 1 6 3h13v18H6a2 2 0 0 1-2-1.5z" /><path d="M8 3v18" />
    </svg>
  );
}

export function IconLoans({ size = 19 }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M3 8h14l-4-4" /><path d="M21 16H7l4 4" />
    </svg>
  );
}

export function IconMembers({ size = 19 }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="3" />
      <path d="M22 20v-2a4 4 0 0 0-3-3.8" /><path d="M16 4.2a3 3 0 0 1 0 5.6" />
    </svg>
  );
}

export function IconSettings({ size = 19 }) {
  return (
    <svg width={size} height={size} {...base}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 8 19.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.7 8l-.1-.1a2 2 0 1 1 2.8-2.8L7.5 5A1.7 1.7 0 0 0 10 4.7V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1.1z" />
    </svg>
  );
}

export function IconHelp({ size = 19 }) {
  return (
    <svg width={size} height={size} {...base}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.2 9.2a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.9-2.8 2.9" /><path d="M12 17.5v.01" />
    </svg>
  );
}

export function IconMore({ size = 19 }) {
  return (
    <svg width={size} height={size} {...base}>
      <circle cx="5" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="19" cy="12" r="1.4" />
    </svg>
  );
}

export function IconSearch({ size = 17 }) {
  return (
    <svg width={size} height={size} {...base}>
      <circle cx="11" cy="11" r="7" /><path d="m20 20-4.3-4.3" />
    </svg>
  );
}

export function IconSun({ size = 16 }) {
  return (
    <svg width={size} height={size} {...base}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
    </svg>
  );
}

export function IconMoon({ size = 16 }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
    </svg>
  );
}

export function IconBell({ size = 18 }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  );
}

export function IconChevron({ size = 15 }) {
  return (
    <svg width={size} height={size} {...base} style={{ color: 'var(--muted)' }}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function IconBorrow({ size = 19 }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M4 4h7v16H4z" /><path d="M13 6h7v14h-7z" /><path d="M13 10h7" />
    </svg>
  );
}

export function IconTag({ size = 16 }) {
  return (
    <svg width={size} height={size} {...base}>
      <path d="M3 3h8l10 10-8 8L3 11z" /><path d="M7.5 7.5v.01" />
    </svg>
  );
}
