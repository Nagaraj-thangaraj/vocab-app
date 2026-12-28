import { useEffect, useState } from 'react';
import Book from './Book.jsx';
import Icon from './Icon.jsx';

// key = server type, value = [singular, plural]
const TABS = {
  word: ['Word', 'Words'],
  idiom: ['Idiom', 'Idioms'],
  phrasal: ['Phrasal Verb', 'Phrasal Verbs'],
  sentence: ['Sentence', 'Sentences'],
  proverb: ['Proverb', 'Proverbs'],
  collocation: ['Collocation', 'Collocations'],
  slang: ['Slang', 'Slang'],
  grammar: ['Grammar Note', 'Grammar Notes'],
};
const empty = { text: '', meaning: '' };
const input = 'w-full min-w-0 text-base rounded-xl border border-indigo-200 bg-white px-4 py-2.5 shadow-sm dark:border-indigo-800 dark:bg-[#1d1c40] focus:outline-2 focus:outline-amber-500';
const btn = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 transition hover:-translate-y-0.5 disabled:opacity-40 dark:border-indigo-800 dark:bg-[#1d1c40]';

async function api(url, method = 'GET', body) {
  const res = await fetch('/api/entries' + url, {
    method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Server connect aagala');
  return data;
}

const blank = { items: [], total: 0, pages: 1, page: 1, q: '' };
const WIDE = '(min-width: 768px)';

export default function App() {
  const [type, setType] = useState('word');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(4); // entries on one book page
  const [wide, setWide] = useState(() => matchMedia(WIDE).matches);
  const limit = wide ? per * 2 : per; // two pages open on wide screens
  const [order, setOrder] = useState('asc');
  const [data, setData] = useState(blank);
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
    const mq = matchMedia(WIDE);
    const onChange = () => { setWide(mq.matches); setPage(1); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const d = await api('?' + new URLSearchParams({ type, search, page, limit, order }));
        if (stale) return;
        if (page > d.pages) setPage(d.pages);
        else setData({ ...d, page, q: JSON.stringify([type, search, limit, order]) });
      } catch (e) { if (!stale) setError(e.message); }
    }, search ? 300 : 0);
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

  function edit(item) {
    setEditId(item._id);
    setForm({ text: item.text, meaning: item.meaning });
    window.scrollTo(0, 0);
  }

  return (
    <div className="min-h-screen desk text-slate-900 dark:text-slate-100">
      <main className="mx-auto max-w-4xl xl:max-w-6xl space-y-4 p-3 sm:p-6 lg:py-8">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#7a2246] sm:text-4xl dark:text-amber-300"><Icon name="book" className="h-8 w-8 sm:h-10 sm:w-10" />My Word Book</h1>
          <button onClick={toggleTheme} className={btn}><Icon name={dark ? 'sun' : 'moon'} />{dark ? 'Light' : 'Dark'}</button>
        </header>

        <nav className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
          {Object.entries(TABS).map(([key, [, plural]]) => (
            <button key={key}
              onClick={() => { setType(key); setPage(1); setSearch(''); setData(blank); reset(); }}
              className={`inline-flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-2xl px-0.5 py-1.5 text-center text-[11px] leading-tight font-medium sm:min-h-11 sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-4 sm:py-0 sm:text-sm transition hover:-translate-y-0.5 ${type === key ? 'bg-[#7a2246] text-amber-100 shadow-lg' : 'bg-white text-indigo-900 shadow-sm dark:bg-[#1d1c40] dark:text-indigo-100'}`}>
              <Icon name={key} className="h-4 w-4" />{plural}
            </button>
          ))}
        </nav>

        <form onSubmit={save} className="space-y-2">
          <input className={input} required placeholder={TABS[type][0]} value={form.text}
            onChange={(e) => setForm({ ...form, text: e.target.value })} />
          <textarea className={input} required rows="2" placeholder="Meaning" value={form.meaning}
            onChange={(e) => setForm({ ...form, meaning: e.target.value })} />
          <button className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7a2246] to-[#4c2a85] px-5 py-2 font-medium text-white shadow-lg transition hover:-translate-y-0.5 sm:w-auto"><Icon name={editId ? 'check' : 'plus'} />{editId ? 'Update' : 'Add'} {TABS[type][0]}</button>
          {editId && <button type="button" onClick={reset} className={`${btn} mt-2 w-full sm:ml-2 sm:mt-0 sm:w-auto`}><Icon name="close" />Cancel</button>}
        </form>
        {error && <p role="alert" className="text-red-700 dark:text-red-400">{error}</p>}

        <div className="relative">
        <span className="pointer-events-none absolute left-3 top-3 text-indigo-400"><Icon name="search" /></span>
        <input className={`${input} !pl-11`} type="search" placeholder="Search..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>

        <Book key={type} data={data} wide={wide} per={per} title={TABS[type][1]} icon={type} onTurn={setPage} onEdit={edit} onDelete={remove} />

        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-2">
            <span>Total: {data.total}</span>
            <button className={btn} onClick={() => { setOrder(order === 'asc' ? 'desc' : 'asc'); setPage(1); }}>
              <Icon name="sort" />{order === 'asc' ? 'A–Z' : 'Z–A'}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button className={btn} disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="left" />Prev</button>
            <span>Page {page} / {data.pages}</span>
            <button className={btn} disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next<Icon name="right" /></button>
          </div>
          <select className={btn} value={per} onChange={(e) => { setPer(Number(e.target.value)); setPage(1); }}>
            {[3, 4, 6, 10].map((n) => <option key={n} value={n}>{n} per book page</option>)}
          </select>
        </div>
      </main>
    </div>
  );
}
