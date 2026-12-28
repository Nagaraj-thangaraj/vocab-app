import { useRef, useState } from 'react';
import Icon from './Icon.jsx';

const act = 'grid h-11 w-11 place-items-center rounded-full transition hover:scale-110 hover:bg-black/5 dark:hover:bg-white/10';

function Sheet({ items, no, side, onEdit, onDelete }) {
  return (
    <div className={`sheet ${side}`}>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {items.map((item) => (
          <li key={item._id} className="rule py-2">
            <div className="flex items-start gap-1">
              <h2 className="min-w-0 flex-1 break-words pt-2 font-serif text-xl font-semibold text-[#7a2246] dark:text-amber-300">{item.text}</h2>
              <button className={`${act} text-indigo-700 dark:text-indigo-300`} aria-label={`Edit ${item.text}`} onClick={() => onEdit(item)}><Icon name="edit" /></button>
              <button className={`${act} text-rose-700 dark:text-rose-400`} aria-label={`Delete ${item.text}`} onClick={() => onDelete(item)}><Icon name="trash" /></button>
            </div>
            <p className="whitespace-pre-wrap break-words">{item.meaning}</p>
          </li>
        ))}
      </ul>
      <span className="pt-2 text-center font-serif text-sm opacity-60">{no}</span>
    </div>
  );
}

export default function Book({ data, wide, per, title, icon, onTurn, onEdit, onDelete }) {
  const [shown, setShown] = useState(data);
  const [old, setOld] = useState(null); // page being turned away
  const startX = useRef(null);
  const [closed, setClosed] = useState(true); // cover swings open on mount

  if (data !== shown) {
    setOld(data.q === shown.q && data.page !== shown.page ? shown : null);
    setShown(data);
  }

  const next = old && shown.page > old.page;
  const sheet = (d, half, side) => (
    <Sheet
      items={wide ? d.items.slice(half * per, (half + 1) * per) : d.items}
      no={wide ? (d.page - 1) * 2 + half + 1 : d.page}
      side={side} onEdit={onEdit} onDelete={onDelete} />
  );
  const turn = (step) => {
    const p = data.page + step;
    if (!old && p >= 1 && p <= data.pages) onTurn(p);
  };

  let pages, leaf;
  if (wide) {
    pages = <>
      {sheet(old && next ? old : shown, 0, 'left')}
      {sheet(old && !next ? old : shown, 1, 'right')}
    </>;
    if (old) leaf = [
      next ? sheet(old, 1, 'right') : sheet(old, 0, 'left'),
      next ? sheet(shown, 0, 'left') : sheet(shown, 1, 'right'),
    ];
  } else {
    pages = sheet(old && !next ? old : shown, 0, 'right');
    if (old) leaf = [sheet(next ? old : shown, 0, 'right'), <div className="sheet left" />];
  }

  return (
    <div className="book" tabIndex={0} aria-label="Word book. Use arrow keys or swipe to turn pages"
      onKeyDown={(e) => { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1); }}
      onPointerDown={(e) => { startX.current = e.clientX; }}
      onPointerUp={(e) => {
        const dx = e.clientX - startX.current;
        if (startX.current !== null && Math.abs(dx) > 50) turn(dx < 0 ? 1 : -1);
        startX.current = null;
      }}>
      <div className="spread">
        {pages}
        <span className="ribbon" />
        {data.page > 1 && <button className="corner left-0" aria-label="Previous page" onClick={() => turn(-1)} />}
        {data.page < data.pages && <button className="corner right-0 -scale-x-100" aria-label="Next page" onClick={() => turn(1)} />}
        {closed && (
          <div className="cover" onAnimationEnd={() => setClosed(false)}>
            <Icon name={icon} className="h-14 w-14" />
            <span className="font-serif text-3xl">{title}</span>
          </div>
        )}
        {!data.items.length && <p className="absolute inset-x-0 top-1/3 text-center opacity-60">Onnum illa. Mela add pannunga.</p>}
        {leaf && (
          <div key={`${old.page}-${shown.page}`} className={`leaf ${next ? 'next' : 'prev'}`} onAnimationEnd={() => setOld(null)}>
            <div className="face">{leaf[0]}</div>
            <div className="face back">{leaf[1]}</div>
          </div>
        )}
      </div>
    </div>
  );
}
