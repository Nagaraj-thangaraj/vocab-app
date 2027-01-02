import { useState } from 'react';
import Icon from './Icon.jsx';

const COLORS = ['#0f8f83', '#d6336c', '#6741d9', '#1971c2', '#2b8a3e', '#c2410c', '#a21caf', '#9a6700'];

// smooth open / close wrapper; inert keeps hidden fields out of tab order
const Fold = ({ show, children }) => (
  <div className={`fold ${show ? 'show' : ''}`} {...(show ? {} : { inert: '' })}><div>{children}</div></div>
);

export default function Sidebar(p) {
  const [making, setMaking] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [renaming, setRenaming] = useState(null); // key of the section being renamed
  const [newName, setNewName] = useState('');
  const index = p.sections.findIndex((s) => s.key === p.current.key);

  async function create(e) {
    e.preventDefault();
    if (!name.trim()) return;
    if (await p.onAddSection(name.trim(), color)) { setName(''); setMaking(false); }
  }

  function startRename(s) {
    setRenaming(s.key);
    setNewName(s.many);
  }

  async function rename(e, s) {
    e.preventDefault();
    const value = newName.trim();
    if (!value) return;
    if (value === s.many || await p.onRenameSection(s, value)) setRenaming(null);
  }

  return (
    <>
      <div className={`scrim ${p.open ? 'show' : ''}`} onClick={p.onClose} />
      <aside className={`side ${p.open ? 'open' : ''}`} aria-label="Menu">
        <header className="brand">
          <span className="logo"><Icon name="book" className="h-7 w-7" /></span>
          <h1>My Word Book</h1>
          <button className="icon-btn" onClick={p.onTheme} aria-label={p.dark ? 'Light mode' : 'Dark mode'}>
            <span key={String(p.dark)} className="spin"><Icon name={p.dark ? 'sun' : 'moon'} /></span>
          </button>
          <button className="icon-btn close" onClick={p.onClose} aria-label="Close menu"><Icon name="close" /></button>
        </header>

        <label className="search">
          <Icon name="search" />
          <input type="search" placeholder="Search..." aria-label="Search" value={p.search} onChange={(e) => p.onSearch(e.target.value)} />
        </label>

        <button className="cta" aria-expanded={p.adding} onClick={() => p.setAdding(!p.adding)}>
          <span className={`plus ${p.adding ? 'turned' : ''}`}><Icon name="plus" /></span>
          {p.editId ? 'Edit' : 'Add'} {p.current.one}
        </button>
        <Fold show={p.adding}>
          <form onSubmit={p.onSave} className="panel">
            <input className="field" required placeholder={p.current.one} value={p.form.text}
              onChange={(e) => p.setForm({ ...p.form, text: e.target.value })} />
            <textarea className="field" required rows="3" placeholder="Meaning" value={p.form.meaning}
              onChange={(e) => p.setForm({ ...p.form, meaning: e.target.value })} />
            <div className="row">
              <button className="btn main"><Icon name="check" />{p.editId ? 'Update' : 'Save'}</button>
              <button type="button" className="btn" onClick={p.onCancel}>Cancel</button>
            </div>
          </form>
        </Fold>
        {p.error && <p role="alert" className="error" onClick={p.clearError}>{p.error}</p>}

        <nav className="tabs">
          <span className="glider" style={{ transform: `translateY(${index * 52}px)` }} />
          {p.sections.map((s, i) => (
            <div key={s.key} className={`tab ${s.key === p.current.key ? 'on' : ''}`} style={{ '--i': i, '--t': s.color }}>
              {renaming === s.key ? (
                <form className="rename" onSubmit={(e) => rename(e, s)}
                  onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setRenaming(null); } }}>
                  <input className="field" autoFocus required maxLength="30" aria-label={`New name for ${s.many}`}
                    value={newName} onChange={(e) => setNewName(e.target.value)} />
                  <button className="del" aria-label="Save name"><Icon name="check" className="h-4 w-4" /></button>
                  <button type="button" className="del" aria-label="Cancel rename" onClick={() => setRenaming(null)}><Icon name="close" className="h-4 w-4" /></button>
                </form>
              ) : (
                <>
                  <button onClick={() => p.onSelect(s.key)} aria-current={s.key === p.current.key}>
                    <span className="dot"><Icon name={s.key} className="h-4 w-4" /></span>
                    <span className="truncate">{s.many}</span>
                  </button>
                  <button className="del ren" onClick={() => startRename(s)} aria-label={`Rename section ${s.many}`}><Icon name="edit" className="h-4 w-4" /></button>
                  {s.mine && (
                    <button className="del" onClick={() => p.onRemoveSection(s)} aria-label={`Delete section ${s.many}`}><Icon name="trash" className="h-4 w-4" /></button>
                  )}
                </>
              )}
            </div>
          ))}
        </nav>

        <button className="newsec" aria-expanded={making} onClick={() => setMaking(!making)}>
          <span className={`plus ${making ? 'turned' : ''}`}><Icon name="plus" /></span>New section
        </button>
        <Fold show={making}>
          <form onSubmit={create} className="panel">
            <input className="field" required maxLength="30" placeholder="Section name (eg: Synonyms)" value={name} onChange={(e) => setName(e.target.value)} />
            <div className="swatches">
              {COLORS.map((c) => (
                <button type="button" key={c} style={{ background: c }} className={c === color ? 'on' : ''}
                  aria-label={`Colour ${c}`} aria-pressed={c === color} onClick={() => setColor(c)} />
              ))}
            </div>
            <button className="btn main"><Icon name="plus" />Create section</button>
          </form>
        </Fold>

        <footer className="tools">
          <select className="btn" value={p.order} aria-label="Sort entries" onChange={(e) => p.onOrder(e.target.value)}>
            <option value="new">Latest first</option>
            <option value="asc">A–Z</option>
            <option value="desc">Z–A</option>
          </select>
          <select className="btn" value={p.per} aria-label="Entries per book page" onChange={(e) => p.onPer(Number(e.target.value))}>
            {[3, 4, 6, 10].map((n) => <option key={n} value={n}>{n} per page</option>)}
          </select>
        </footer>
      </aside>
    </>
  );
}
