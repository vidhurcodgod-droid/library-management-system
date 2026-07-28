import { useEffect, useState } from 'react';
import { fetchOptions } from '../api/library';
import { useLibrary } from '../context/LibraryContext';

const EMPTY = { title: '', isbn: '', author: '', category: '', total_copies: 1 };
const NEW = '__new__';

export default function BookForm({ onClose }) {
  const { actions } = useLibrary();
  const [form, setForm] = useState(EMPTY);
  const [options, setOptions] = useState({ authors: [], categories: [] });
  const [newCategory, setNewCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    fetchOptions().then(setOptions).catch(() => {});
  }, []);

  const addingCategory = form.category === NEW;

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setProblem('');
  };

  async function save() {
    if (!form.title.trim()) { setProblem('A title is required.'); return; }
    if (!form.author) { setProblem('Pick an author.'); return; }
    if (!form.category) { setProblem('Pick a category.'); return; }
    if (addingCategory && !newCategory.trim()) { setProblem('Name the new category.'); return; }

    setSaving(true);
    let categoryId = form.category;

    // The shelf they want does not exist yet — create it, then file the book.
    if (addingCategory) {
      const created = await actions.addCategory(newCategory.trim());
      if (!created || !created.id) {
        setSaving(false);
        setProblem('The category could not be created, so the book was not saved.');
        return;
      }
      categoryId = created.id;
    }

    const copies = Math.max(1, Number(form.total_copies) || 1);
    const ok = await actions.addBook({
      title: form.title.trim(),
      isbn: form.isbn.trim(),
      author: Number(form.author),
      category: Number(categoryId),
      total_copies: copies,
      available_copies: copies,
    });
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <div className="mg-modal">
      <button className="mg-modal-scrim" aria-label="Close" onClick={onClose} />
      <div className="mg-modal-card">
        <div className="mg-modal-kicker">Catalog</div>
        <h2>Add a title</h2>
        <p>The record is created through /api/books/ and appears on the shelves straight away.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <label className="mg-field">
            <span>Title</span>
            <input className="mg-input" value={form.title} onChange={set('title')} placeholder="Invisible Cities" />
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <label className="mg-field">
              <span>Author</span>
              <select className="mg-input" value={form.author} onChange={set('author')}>
                <option value="">Select…</option>
                {options.authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </label>
            <label className="mg-field">
              <span>Category</span>
              <select className="mg-input" value={form.category} onChange={set('category')}>
                <option value="">Select…</option>
                {options.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                <option value={NEW}>+ New category…</option>
              </select>
            </label>
          </div>

          {addingCategory && (
            <label className="mg-field mg-inline-new">
              <span>New category name</span>
              <input
                className="mg-input"
                value={newCategory}
                placeholder="Graphic novels"
                autoFocus
                onChange={(e) => { setNewCategory(e.target.value); setProblem(''); }}
              />
              <em>Created first, then the book is filed under it.</em>
            </label>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
            <label className="mg-field">
              <span>ISBN</span>
              <input className="mg-input" value={form.isbn} onChange={set('isbn')} placeholder="978-0-15-645380-7" />
            </label>
            <label className="mg-field">
              <span>Copies</span>
              <input className="mg-input" type="number" min="1" value={form.total_copies} onChange={set('total_copies')} />
            </label>
          </div>

          {problem && <div className="mg-error">{problem}</div>}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginTop: 26 }}>
          <button className="mg-btn-quiet" onClick={onClose}>Cancel</button>
          <button className="mg-btn-primary" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : addingCategory ? 'Create shelf & add' : 'Add to catalog'}
          </button>
        </div>
      </div>
    </div>
  );
}
