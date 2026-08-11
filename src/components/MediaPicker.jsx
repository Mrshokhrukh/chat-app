import { useEffect, useRef, useState } from 'react';

// Free Giphy public beta key (demo/development)
const GIPHY_KEY = 'dc6zaTOxFJmzC';

const STICKER_PACKS = [
  { label: 'His-tuyg\'ular', stickers: ['😀','😂','🥹','😍','🥰','😎','🤩','😏','😒','😭','😤','🥳','😴','🫡','🤯','🥸','😇','😈','🤬','😱'] },
  { label: 'Harakatlar', stickers: ['👋','🤝','👍','👎','🙌','👏','🤜','🤛','✌️','🫶','💪','🫂','🤦','🤷','💁','🙋','🫵','👀','💅','🤌'] },
  { label: 'Tabiat', stickers: ['🌸','🌹','🌺','🌻','🌴','🦋','🐶','🐱','🦊','🐻','🐼','🦁','🐸','🦄','🐙','🦀','🌈','⭐','🔥','❄️'] },
  { label: 'Oziq-ovqat', stickers: ['🍕','🍔','🌮','🍜','🍣','🍰','🎂','🧁','🍦','🍩','☕','🧃','🍷','🥤','🍺','🎁','🎉','🎊','🏆','💎'] },
];

export default function MediaPicker({ onSticker, onGif, onClose }) {
  const [tab, setTab]         = useState('stickers'); // 'stickers' | 'gifs'
  const [gifQuery, setGifQ]   = useState('');
  const [gifs, setGifs]       = useState([]);
  const [gifLoad, setGifLoad] = useState(false);
  const [pack, setPack]       = useState(0);
  const timerRef = useRef(null);
  const ref      = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  // Trending GIFs on open
  useEffect(() => {
    if (tab !== 'gifs') return;
    fetchGifs('trending');
  }, [tab]);

  const fetchGifs = async (q) => {
    setGifLoad(true);
    try {
      const endpoint = q === 'trending'
        ? `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_KEY}&limit=24&rating=g`
        : `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_KEY}&q=${encodeURIComponent(q)}&limit=24&rating=g`;
      const res  = await fetch(endpoint);
      const data = await res.json();
      setGifs(data.data ?? []);
    } catch { setGifs([]); }
    setGifLoad(false);
  };

  const handleGifSearch = (val) => {
    setGifQ(val);
    clearTimeout(timerRef.current);
    if (!val.trim()) { fetchGifs('trending'); return; }
    timerRef.current = setTimeout(() => fetchGifs(val.trim()), 400);
  };

  return (
    <div
      ref={ref}
      style={{
        position: 'absolute', bottom: 52, left: 0,
        width: 340, maxHeight: 420,
        background: 'var(--bg-header)', border: '1px solid var(--border-color)',
        borderRadius: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden', zIndex: 40,
      }}
    >
      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', flexShrink: 0 }}>
        {['stickers', 'gifs'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              flex: 1, padding: '10px 0', border: 'none', background: 'none',
              fontWeight: tab === t ? 700 : 400,
              color: tab === t ? '#0084ff' : 'var(--text-secondary)',
              borderBottom: tab === t ? '2px solid #0084ff' : '2px solid transparent',
              cursor: 'pointer', fontSize: 13, transition: 'color 0.15s',
              textTransform: 'uppercase', letterSpacing: '0.5px',
            }}
          >
            {t === 'stickers' ? '🎭 Stickerlar' : '🎞 GIFs'}
          </button>
        ))}
      </div>

      {/* Stickers tab */}
      {tab === 'stickers' && (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          {/* Pack selector */}
          <div style={{ display: 'flex', gap: 4, padding: '8px 10px', borderBottom: '1px solid var(--border-color)', overflowX: 'auto', flexShrink: 0 }}>
            {STICKER_PACKS.map((p, i) => (
              <button
                key={i}
                onClick={() => setPack(i)}
                style={{
                  padding: '4px 10px', borderRadius: 8, border: 'none',
                  background: pack === i ? '#0084ff' : 'var(--bg-chat)',
                  color: pack === i ? '#fff' : 'var(--text-secondary)',
                  cursor: 'pointer', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
                  transition: 'background 0.12s',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          {/* Sticker grid */}
          <div style={{ display: 'flex', flexWrap: 'wrap', padding: 8, gap: 2, overflowY: 'auto' }}>
            {STICKER_PACKS[pack].stickers.map((s, i) => (
              <button
                key={i}
                onClick={() => { onSticker(s); onClose(); }}
                style={{
                  width: 44, height: 44, border: 'none', background: 'none', cursor: 'pointer',
                  fontSize: 26, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'background 0.1s, transform 0.1s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-chat)'; e.currentTarget.style.transform = 'scale(1.2)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.transform = 'scale(1)'; }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* GIFs tab */}
      {tab === 'gifs' && (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border-color)', flexShrink: 0 }}>
            <input
              value={gifQuery}
              onChange={e => handleGifSearch(e.target.value)}
              placeholder="GIF qidirish..."
              style={{
                width: '100%', padding: '7px 12px', borderRadius: 10,
                border: '1px solid var(--border-color)', background: 'var(--bg-chat)',
                color: 'var(--text-primary)', fontSize: 13, outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 6, display: 'flex', flexWrap: 'wrap', gap: 4, alignContent: 'flex-start' }}>
            {gifLoad && <div style={{ width: '100%', textAlign: 'center', padding: 20, color: 'var(--text-secondary)', fontSize: 13 }}>Yuklanmoqda...</div>}
            {!gifLoad && gifs.length === 0 && (
              <div style={{ width: '100%', textAlign: 'center', padding: 20, color: 'var(--text-secondary)', fontSize: 13 }}>GIF topilmadi</div>
            )}
            {gifs.map(gif => {
              const url   = gif.images?.fixed_height_small?.url ?? gif.images?.downsized?.url;
              const still = gif.images?.fixed_height_still?.url;
              if (!url) return null;
              return (
                <div
                  key={gif.id}
                  onClick={() => { onGif(url); onClose(); }}
                  style={{ width: 'calc(33.33% - 3px)', cursor: 'pointer', borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}
                  onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
                  onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                >
                  <img src={url} alt={gif.title} style={{ width: '100%', height: 80, objectFit: 'cover', display: 'block' }} loading="lazy" />
                </div>
              );
            })}
          </div>
          <div style={{ padding: '4px 10px 6px', flexShrink: 0, textAlign: 'right' }}>
            <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>Powered by GIPHY</span>
          </div>
        </div>
      )}
    </div>
  );
}
