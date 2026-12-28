import { useRef, useState } from 'react';
import Icon from './Icon.jsx';

const STRIPS = 8; // more strips = smoother page bend

function Sheet({ items, no, side, onEdit, onDelete }) {
  return (
    <div className={`sheet ${side}`}>
      <ul>
        {items.map((item, i) => (
          <li key={item._id} style={{ '--i': i }}>
            <div className="flex items-start gap-1">
              <h2>{item.text}</h2>
              <button className="act" aria-label={`Edit ${item.text}`} onClick={() => onEdit(item)}><Icon name="edit" /></button>
              <button className="act danger" aria-label={`Delete ${item.text}`} onClick={() => onDelete(item)}><Icon name="trash" /></button>
            </div>
            <p>{item.meaning}</p>
          </li>
        ))}
      </ul>
      <span className="folio">{no}</span>
    </div>
  );
}

// A turning page: strips are nested, so each one bends a little more than the last.
function Strip({ i, front, back, mirror }) {
  const a = mirror ? STRIPS - 1 - i : i; // which slice of the front page
  const b = STRIPS - 1 - a; // the back side is flipped
  return (
    <div className={`strip ${i ? 'bend' : 'root'}`}>
      <div className="face"><div className="slice" style={{ left: `${-a * 100}%` }}>{front}</div></div>
      <div className="face back"><div className="slice" style={{ left: `${-b * 100}%` }}>{back}</div></div>
      {i < STRIPS - 1 && <Strip i={i + 1} front={front} back={back} mirror={mirror} />}
    </div>
  );
}

export default function Book({ data, wide, per, title, icon, onTurn, onEdit, onDelete }) {
  const [shown, setShown] = useState(data);
  const [old, setOld] = useState(null); // page being turned away
  const [closed, setClosed] = useState(true); // cover swings open on mount
  const startX = useRef(null);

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

  let pages, front, back;
  if (wide) {
    pages = <>
      {sheet(old && next ? old : shown, 0, 'left')}
      {sheet(old && !next ? old : shown, 1, 'right')}
    </>;
    if (old) {
      front = next ? sheet(old, 1, 'right') : sheet(old, 0, 'left');
      back = next ? sheet(shown, 0, 'left') : sheet(shown, 1, 'right');
    }
  } else {
    pages = sheet(old && !next ? old : shown, 0, 'right');
    if (old) {
      front = sheet(next ? old : shown, 0, 'right');
      back = <div className="sheet left" />;
    }
  }
  const mirror = wide && old && !next;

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
        {data.page > 1 && <button className="corner prevc" aria-label="Previous page" onClick={() => turn(-1)} />}
        {data.page < data.pages && <button className="corner nextc" aria-label="Next page" onClick={() => turn(1)} />}
        {!closed && !data.items.length && <p className="empty">The Section Is Empty. Just Add It From The Menu.</p>}
        {old && (
          <div key={`${old.page}-${shown.page}`}
            className={`leaf ${mirror ? 'mirror' : next ? 'next' : 'back-in'}`}
            onAnimationEnd={(e) => { if (e.target.classList.contains('root')) setOld(null); }}>
            <Strip i={0} front={front} back={back} mirror={mirror} />
          </div>
        )}
        {closed && (
          <div className="cover" onAnimationEnd={(e) => { if (e.target === e.currentTarget) setClosed(false); }}>
            <div className="lid">
              <Icon name={icon} className="h-16 w-16" />
              <span>{title}</span>
            </div>
            <div className="lining" />
          </div>
        )}
      </div>
    </div>
  );
}
