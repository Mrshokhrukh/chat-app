import { useEffect, useRef, useState } from 'react';

const BACKEND = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

export default function SearchModal({ onClose, onJumpRoom }) {
  const [q, setQ]         = useState('');
  const [room, setRoom]   = useState('');
  const [results, setRes] = useState([]);
  const [loading, setLd]  = useState(false);
  const inputRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    clearTimeout(timerRef.current);
    if (q.trim().length < 2) { setRes([]); return; }
    setLd(true);
    timerRef.current = setTimeout(async () => {
      try {
        const url = `${BACKEND}/api/search?q=${encodeURIComponent(q.trim())}${room ? `&room=${room}` : ''}`;
        const r   = await fetch(url);
        setRes(await r.json());
      } catch { setRes([]); }
      setLd(false);
    }, 400);
  }, [q, room]);

  const highlight = (text) => {
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark style={{ background: '#ffe066', borderRadius: 2, padding: '0 1px' }}>{text.slice(idx, idx + q.length)}</mark>
        {text.slice(idx + q.length)}
      </>
    );
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 100, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 80 }}
      onClick={onClose}
    >
      <div
        className="modal-box"
        style={{ background: 'var(--bg-header)', borderRadius: 16, width: '100%', maxWidth: 540, boxShadow: '0 24px 64px rgba(0,0,0,0.3)', overflow: 'hidden' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ fontSize: 18, color: 'var(--text-secondary)' }}>🔍</span>
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={e => e.key === 'Escape' && onClose()}
            placeholder="Xabar qidiring..."
            style={{ flex: 1, border: 'none', background: 'none', fontSize: 16, color: 'var(--text-primary)', outline: 'none' }}
          />
          <input
            value={room}
            onChange={e => setRoom(e.target.value)}
            placeholder="kanal filtri"
            style={{ width: 110, padding: '5px 10px', borderRadius: 8, border: '1px solid var(--border-color)', background: 'var(--bg-chat)', fontSize: 12, color: 'var(--text-primary)', outline: 'none' }}
          />
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)' }}>✕</button>
        </div>

        {/* Results */}
        <div style={{ maxHeight: 400, overflowY: 'auto' }}>
          {loading && (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14 }}>Qidirilmoqda...</div>
          )}

          {!loading && q.trim().length >= 2 && results.length === 0 && (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 14 }}>Hech narsa topilmadi</div>
          )}

          {results.map(msg => (
            <div
              key={msg.id}
              onClick={() => { onJumpRoom(msg.room, msg.id); onClose(); }}
              style={{ padding: '12px 20px', borderBottom: '1px solid var(--border-color)', cursor: 'pointer', transition: 'background 0.1s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-chat)'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ fontWeight: 700, fontSize: 13, color: msg.color }}>{msg.username}</span>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>#{msg.room}</span>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginLeft: 'auto' }}>{msg.time}</span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.45 }}>
                {highlight(msg.text)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
