import { useEffect, useState } from 'react';

const TABS = { word: 'Word', idiom: 'Idiom', sentence: 'Sentence' };
const empty = { text: '', meaning: '' };
const input = 'w-full rounded border border-slate-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-800 focus:outline-2 focus:outline-teal-700';
const btn = 'rounded border border-slate-300 px-3 py-1.5 disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800';

async function api(url, method = 'GET', body) {
  const res = await fetch('/api/entries' + url, {
    method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Server connect aagala');
  return data;
}

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const PENCIL = 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4';
const TRASH = 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5';

export default function App() {
  const [type, setType] = useState('word');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [order, setOrder] = useState('asc');
  const [data, setData] = useState({ items: [], total: 0, pages: 1 });
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0); // reload trigger
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {}
  }

  useEffect(() => {
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const d = await api('?' + new URLSearchParams({ type, search, page, limit, order }));
        if (stale) return;
        if (page > d.pages) setPage(d.pages);
        else setData(d);
      } catch (e) { if (!stale) setError(e.message); }
    }, 300);
    return () => { stale = true; clearTimeout(t); };
  }, [type, search, page, limit, order, version]);

  const reset = () => { setForm(empty); setEditId(null); setError(''); };
  const reload = () => setVersion((v) => v + 1);

  async function save(e) {
    e.preventDefault();
    try {
      if (editId) await api('/' + editId, 'PUT', form);
      else await api('', 'POST', { ...form, type });
      reset(); reload();
    } catch (err) { setError(err.message); }
  }

  async function remove(item) {
    if (!window.confirm(`"${item.text}" delete pannava?`)) return;
    try { await api('/' + item._id, 'DELETE'); if (item._id === editId) reset(); reload(); }
    catch (err) { setError(err.message); }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <main className="mx-auto max-w-4xl space-y-4 p-3 sm:p-6">
        <header className="flex items-center justify-between">
          <h1 className="font-serif text-2xl sm:text-3xl">My Word Book</h1>
          <button onClick={toggleTheme} className={btn}>{dark ? 'Light theme' : 'Dark theme'}</button>
        </header>

        <nav className="flex gap-4 overflow-x-auto border-b border-slate-300 dark:border-slate-700">
          {Object.entries(TABS).map(([key, label]) => (
            <button key={key}
              onClick={() => { setType(key); setPage(1); setSearch(''); setData({ items: [], total: 0, pages: 1 }); reset(); }}
              className={`border-b-4 pb-2 ${type === key ? 'border-teal-700 font-semibold dark:border-teal-400' : 'border-transparent'}`}>
              {label}s
            </button>
          ))}
        </nav>

        <form onSubmit={save} className="space-y-2">
          <input className={input} required placeholder={TABS[type]} value={form.text}
            onChange={(e) => setForm({ ...form, text: e.target.value })} />
          <textarea className={input} required rows="2" placeholder="Meaning" value={form.meaning}
            onChange={(e) => setForm({ ...form, meaning: e.target.value })} />
          <button className="w-full rounded bg-teal-700 px-4 py-2 text-white sm:w-auto">{editId ? 'Update' : 'Add'} {TABS[type]}</button>
          {editId && <button type="button" onClick={reset} className={`${btn} mt-2 w-full sm:ml-2 sm:mt-0 sm:w-auto`}>Cancel</button>}
        </form>
        {error && <p role="alert" className="text-red-700 dark:text-red-400">{error}</p>}

        <input className={input} type="search" placeholder="Search..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />

        <div className="overflow-x-auto rounded border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800">
          <table className="block w-full text-left sm:table">
            <thead className="block bg-slate-100 sm:table-header-group dark:bg-slate-700">
              <tr>
                <th className="block p-3 sm:table-cell">
                  <button onClick={() => { setOrder(order === 'asc' ? 'desc' : 'asc'); setPage(1); }}>
                    {TABS[type]} {order === 'asc' ? '(A–Z)' : '(Z–A)'}
                  </button>
                </th>
                <th className="hidden p-3 sm:table-cell">Meaning</th>
                <th className="hidden p-3 sm:table-cell">Actions</th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {data.items.map((item) => (
                <tr key={item._id} className="grid grid-cols-[1fr_auto] border-t border-slate-200 align-top sm:table-row dark:border-slate-700">
                  <td className="min-w-0 break-words p-3 font-serif text-lg">{item.text}</td>
                  <td className="order-3 col-span-2 whitespace-pre-wrap break-words px-3 pb-3 sm:p-3">{item.meaning}</td>
                  <td className="whitespace-nowrap p-1 sm:p-2">
                    <button title="Edit" aria-label={`Edit ${item.text}`} className="rounded p-2 text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-slate-700"
                      onClick={() => { setEditId(item._id); setForm({ text: item.text, meaning: item.meaning }); window.scrollTo(0, 0); }}><Icon d={PENCIL} /></button>
                    <button title="Delete" aria-label={`Delete ${item.text}`} className="rounded p-2 text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-slate-700"
                      onClick={() => remove(item)}><Icon d={TRASH} /></button>
                  </td>
                </tr>
              ))}
              {!data.items.length && (
                <tr className="block sm:table-row"><td colSpan="3" className="block sm:table-cell p-6 text-center text-slate-500 dark:text-slate-400">Onnum illa. Mela add pannunga.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <span>Total: {data.total}</span>
          <div className="flex items-center gap-2">
            <button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
            <span>Page {page} / {data.pages}</span>
            <button className={btn} disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
          <select className={btn} value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}>
            {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n} per page</option>)}
          </select>
        </div>
      </main>
    </div>
  );
}
