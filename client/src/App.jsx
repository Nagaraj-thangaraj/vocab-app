import { useEffect, useState } from 'react';
import Book from './Book.jsx';
import Sidebar from './Sidebar.jsx';
import Icon from './Icon.jsx';
import { Toast, Confirm } from './Feedback.jsx';

const BUILTIN = [
  { key: 'word', one: 'vocabulary', many: 'vocabulary', color: '#0f8f83' },
  { key: 'idiom', one: 'Idiom', many: 'Idioms', color: '#d6336c' },
  { key: 'phrasal', one: 'Phrasal Verb', many: 'Phrasal Verbs', color: '#6741d9' },
  { key: 'sentence', one: 'Sentence', many: 'Sentences', color: '#1971c2' },
  { key: 'proverb', one: 'Proverb', many: 'Proverbs', color: '#2b8a3e' },
  { key: 'collocation', one: 'Collocation', many: 'Collocations', color: '#c2410c' },
 
  { key: 'grammar', one: 'Grammar Note', many: 'Grammar Notes', color: '#9a6700' },
];
const empty = { text: '', meaning: '' };
const blank = { items: [], total: 0, pages: 1, page: 1, q: '' };
const WIDE = '(min-width: 768px)';

async function api(url, method = 'GET', body) {
  const res = await fetch('/api' + url, {
    method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Server connect aagala');
  return data;
}

export default function App() {
  const [custom, setCustom] = useState([]);
  const [type, setType] = useState('word');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(4); // entries on one book page
  const [wide, setWide] = useState(() => matchMedia(WIDE).matches);
  // 'new' = latest first, 'asc' = A–Z, 'desc' = Z–A
  const [order, setOrder] = useState(() => {
    try { return localStorage.getItem('order') || 'new'; } catch { return 'new'; }
  });
  const [data, setData] = useState(blank);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [adding, setAdding] = useState(false); // add form open
  const [menu, setMenu] = useState(false); // mobile drawer
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [ask, setAsk] = useState(null); // pending delete: { title, text, run }
  const [version, setVersion] = useState(0); // reload trigger
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  // custom-la new sections um irukkum, rename panna built-in sections oda name um irukkum
  const sections = [
    ...BUILTIN.map((s) => {
      const renamed = custom.find((c) => c.key === s.key);
      return renamed ? { ...s, one: renamed.name, many: renamed.name } : s;
    }),
    ...custom.filter((c) => !BUILTIN.some((s) => s.key === c.key))
      .map((c) => ({ key: c.key, one: c.name, many: c.name, color: c.color, mine: true })),
  ];
  const current = sections.find((s) => s.key === type) || BUILTIN[0];
  const limit = wide ? per * 2 : per;

  useEffect(() => {
    api('/categories').then(setCustom).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const mq = matchMedia(WIDE);
    const onChange = () => { setWide(mq.matches); setPage(1); };
    const onKey = (e) => { if (e.key === 'Escape') setMenu(false); };
    mq.addEventListener('change', onChange);
    window.addEventListener('keydown', onKey);
    return () => { mq.removeEventListener('change', onChange); window.removeEventListener('keydown', onKey); };
  }, []);

  useEffect(() => {
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const d = await api('/entries?' + new URLSearchParams({ type, search, page, limit, order }));
        if (stale) return;
        if (page > d.pages) setPage(d.pages);
        else setData({ ...d, page, q: JSON.stringify([type, search, limit, order]) });
      } catch (e) { if (!stale) setError(e.message); }
    }, search ? 300 : 0);
    return () => { stale = true; clearTimeout(t); };
  }, [type, search, page, limit, order, version]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {}
  }

  const reset = () => { setForm(empty); setEditId(null); setError(''); };
  const reload = () => setVersion((v) => v + 1);
  const notify = (kind, text) => setToast({ kind, text, id: Date.now() });
  const confirmYes = () => { const { run } = ask; setAsk(null); run(); };

  function open(key) {
    setMenu(false);
    if (key === type) return;
    setType(key); setPage(1); setSearch(''); setData(blank); reset();
  }

  function changeOrder(next) {
    setOrder(next); setPage(1);
    try { localStorage.setItem('order', next); } catch {}
  }

  async function renameSection(sec, name) {
    try {
      const saved = await api('/categories/' + sec.key, 'PUT', { name });
      setCustom((list) => list.some((c) => c.key === saved.key)
        ? list.map((c) => (c.key === saved.key ? saved : c))
        : [...list, saved]);
      setError('');
      notify('update', `Section renamed to ${saved.name}`);
      return true;
    } catch (err) { setError(err.message); notify('error', err.message); return false; }
  }

  async function save(e) {
    e.preventDefault();
    try {
      if (editId) await api('/entries/' + editId, 'PUT', form);
      else await api('/entries', 'POST', { ...form, type });
      notify(editId ? 'update' : 'add', editId ? `${current.one} updated` : `${current.one} added`);
      if (editId) { setAdding(false); setMenu(false); }
      if (!editId && order === 'new') setPage(1); // pudhu entry first page-la theriyum
      reset(); reload();
    } catch (err) { setError(err.message); notify('error', err.message); }
  }

  function remove(item) {
    setAsk({
      title: `"${item.text}" Do You Want To Delete This ?`,
      text: "If you delete it, you won't get it back",
      run: async () => {
        try {
          await api('/entries/' + item._id, 'DELETE');
          if (item._id === editId) reset();
          notify('delete', `"${item.text}" deleted`); reload();
        } catch (err) { notify('error', err.message); }
      },
    });
  }

  function edit(item) {
    setEditId(item._id);
    setForm({ text: item.text, meaning: item.meaning });
    setAdding(true); setMenu(true);
  }

  // returns true when saved, so the sidebar can close its form
  async function addSection(name, color) {
    try {
      const c = await api('/categories', 'POST', { name, color });
      setCustom((list) => [...list, c]);
      open(c.key);
      notify('add', `${c.name} section created`);
      return true;
    } catch (err) { setError(err.message); notify('error', err.message); return false; }
  }

  function removeSection(sec) {
    setAsk({
      title: `"${sec.many}" Do You Want To Delete The Section?`,
      text: 'All the entries in it will be deleted',
      run: async () => {
        try {
          await api('/categories/' + sec.key, 'DELETE');
          setCustom((list) => list.filter((c) => c.key !== sec.key));
          if (sec.key === type) open('word');
          notify('delete', `${sec.many} section deleted`);
        } catch (err) { notify('error', err.message); }
      },
    });
  }

  return (
    <div className="app" style={{ '--c': current.color }}>
      <div className="aurora" aria-hidden="true"><i /><i /><i /></div>

      <Sidebar
        open={menu} onClose={() => setMenu(false)}
        sections={sections} current={current} onSelect={open}
        onAddSection={addSection} onRemoveSection={removeSection} onRenameSection={renameSection}
        adding={adding} setAdding={setAdding}
        form={form} setForm={setForm} editId={editId} onSave={save} onCancel={() => { reset(); setAdding(false); }}
        error={error} clearError={() => setError('')}
        search={search} onSearch={(v) => { setSearch(v); setPage(1); }}
        order={order} onOrder={changeOrder}
        per={per} onPer={(n) => { setPer(n); setPage(1); }}
        dark={dark} onTheme={toggleTheme} />

      <main className="stage">
        <div className="topbar">
          <button className="pill" onClick={() => setMenu(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <strong>{current.many}</strong>
          <button className="pill solid" onClick={() => { reset(); setAdding(true); setMenu(true); }} aria-label={`Add ${current.one}`}><Icon name="plus" /></button>
        </div>

        <Book key={type} data={data} wide={wide} per={per} title={current.many} icon={type} onTurn={setPage} onEdit={edit} onDelete={remove} />

        <div className="pager">
          <button className="pill" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="left" />Prev</button>
          <span>Page {page} / {data.pages}<small>{data.total} total</small></span>
          <button className="pill" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next<Icon name="right" /></button>
        </div>
      </main>

      <Toast toast={toast} onClose={() => setToast(null)} />
      <Confirm ask={ask} onNo={() => setAsk(null)} onYes={confirmYes} />
    </div>
  );
}
