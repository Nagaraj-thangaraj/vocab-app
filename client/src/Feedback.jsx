import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';

const KINDS = { add: 'plus', update: 'check', delete: 'trash', error: 'close' };

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  return (
    <div key={toast.id} className={`toast ${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
      <span className="toast-icon"><Icon name={KINDS[toast.kind]} /></span>
      <span className="toast-text">{toast.text}</span>
      <button onClick={onClose} aria-label="Close message"><Icon name="close" className="h-4 w-4" /></button>
      <i />
    </div>
  );
}

export function Confirm({ ask, onNo, onYes }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ask && !ref.current.open) ref.current.showModal();
    if (!ask && ref.current.open) ref.current.close();
  }, [ask]);

  return (
    <dialog ref={ref} className="confirm" aria-labelledby="confirm-title"
      onCancel={(e) => { e.preventDefault(); onNo(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onNo(); }}>
      {ask && (
        <div className="confirm-box">
          <span className="bin"><Icon name="trash" className="h-8 w-8" /></span>
          <h2 id="confirm-title">{ask.title}</h2>
          <p>{ask.text}</p>
          <div>
            <button autoFocus className="no" onClick={onNo}>No</button>
            <button className="yes" onClick={onYes}>Yes, delete</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
