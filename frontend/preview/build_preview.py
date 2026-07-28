#!/usr/bin/env python3
"""Bundle the actual src/ components into one runnable preview.html.

Imports/exports are stripped and the API layer is swapped for preview/mocks.jsx,
so what renders here is the same component code that ships in the Vite app.
"""
import re
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'preview' / 'preview.html'

ORDER = [
    'src/lib/roles.js',
    'src/lib/format.js',
    'src/lib/notifications.js',
    'src/components/Icons.jsx',
    'preview/mocks.jsx',
    'src/components/Gate.jsx',
    'src/components/Sidebar.jsx',
    'src/components/UserMenu.jsx',
    'src/components/NotificationPanel.jsx',
    'src/components/Topbar.jsx',
    'src/components/BookForm.jsx',
    'src/screens/Dashboard.jsx',
    'src/screens/Catalog.jsx',
    'src/screens/Borrow.jsx',
    'src/screens/Loans.jsx',
    'src/screens/Members.jsx',
    'src/screens/Settings.jsx',
    'src/screens/Help.jsx',
    'src/App.jsx',
]

IMPORT_FROM = re.compile(r"^import[\s\S]*?from\s*['\"][^'\"]+['\"];?\s*$", re.M)
IMPORT_SIDE = re.compile(r"^import\s*['\"][^'\"]+['\"];?\s*$", re.M)


def strip(source: str) -> str:
    source = IMPORT_FROM.sub('', source)
    source = IMPORT_SIDE.sub('', source)
    source = source.replace('export default function', 'function')
    source = source.replace('export function', 'function')
    source = source.replace('export const', 'const')
    source = re.sub(r'^export default \w+;\s*$', '', source, flags=re.M)
    return source.strip()


def main() -> None:
    css = (ROOT / 'src/styles/marginalia.css').read_text()
    parts = []
    for rel in ORDER:
        code = strip((ROOT / rel).read_text())
        parts.append(f'/* ===== {rel} ===== */\n{code}\n')
    body = '\n'.join(parts)

    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Marginalia — preview</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800;900&family=Instrument+Serif:ital@0;1&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<style>
{css}
</style>
</head>
<body>
<div id="root"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/7.23.5/babel.min.js"></script>
<script type="text/babel" data-presets="react">
const {{ useState, useEffect, useMemo, useCallback, useRef, createContext, useContext }} = React;

{body}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
</script>
</body>
</html>
"""
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(html)
    print(f'wrote {OUT} ({len(html)} bytes)')


if __name__ == '__main__':
    main()
