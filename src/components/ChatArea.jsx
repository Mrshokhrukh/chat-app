import { useEffect, useRef, useState } from 'react';
import Message from './Message';
import SearchModal from './SearchModal';
import MediaPicker from './MediaPicker';

const QUICK_EMOJIS = ['😀', '😂', '❤️', '👍', '🔥', '🎉', '👏', '😍'];
const BACKEND = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

const SendIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
);

export default function ChatArea({
  activeChat, messages, username, typing,
  onSend, onReact, onTypingStart, onTypingStop,
  onEdit, onDelete, onOpenSidebar,
}) {
  const [text, setText]           = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showMedia, setMedia]     = useState(false);
  const [showSearch, setSearch]   = useState(false);
  const [replyTo, setReplyTo]     = useState(null);
  const [showFab, setFab]         = useState(false);
  const [uploading, setUploading] = useState(false);
  const [atUsers, setAtUsers]     = useState([]);

  const bottomRef  = useRef(null);
  const inputRef   = useRef(null);
  const timerRef   = useRef(null);
  const scrollRef  = useRef(null);
  const fileRef    = useRef(null);

  const isRoom   = activeChat.startsWith('room:');
  const chatName = isRoom ? activeChat.slice(5) : activeChat.slice(3);

  // Scroll to bottom on new messages
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    if (near) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    else setFab(true);
  }, [messages]);

  // Scroll FAB visibility
  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    setFab(!near);
  };

  // Reset on chat switch
  useEffect(() => {
    setText('');
    setShowEmoji(false);
    setMedia(false);
    setReplyTo(null);
    setFab(false);
    clearTimeout(timerRef.current);
    inputRef.current?.focus();
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'instant' }), 50);
  }, [activeChat]);

  // Clipboard paste → upload image
  useEffect(() => {
    const handler = async (e) => {
      const items = Array.from(e.clipboardData?.items ?? []);
      const imgItem = items.find(it => it.type.startsWith('image'));
      if (!imgItem) return;
      e.preventDefault();
      const file = imgItem.getAsFile();
      if (file) await uploadFile(file);
    };
    window.addEventListener('paste', handler);
    return () => window.removeEventListener('paste', handler);
  }, [activeChat]);

  const uploadFile = async (file) => {
    if (file.size > 10 * 1024 * 1024) { alert('Fayl hajmi 10MB dan oshmasin'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res  = await fetch(`${BACKEND}/api/upload`, { method: 'POST', body: fd });
      const data = await res.json();
      if (data.url) {
        onSend('', replyTo, { url: data.url, type: data.type, name: data.name });
        setReplyTo(null);
      }
    } catch (err) { console.error('Upload xato:', err); }
    setUploading(false);
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (file) await uploadFile(file);
    e.target.value = '';
  };

  const handleChange = (e) => {
    const val = e.target.value;
    setText(val);
    onTypingStart();
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(onTypingStop, 1500);

    // @mention detection — basic, just demo
    const atMatch = val.match(/@(\w*)$/);
    setAtUsers(atMatch ? [atMatch[1]] : []);
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim(), replyTo, null);
    setText('');
    setReplyTo(null);
    setAtUsers([]);
    clearTimeout(timerRef.current);
    onTypingStop();
    inputRef.current?.focus();
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
    if (e.key === 'Escape') { setShowEmoji(false); setReplyTo(null); }
  };

  const typers = typing.filter(u => u !== username);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0, position: 'relative' }}>

      {/* ── Header ── */}
      <div style={{
        padding: '0 16px', height: 56,
        display: 'flex', alignItems: 'center', gap: 10,
        background: 'var(--bg-header)', borderBottom: '1px solid var(--border-color)',
        flexShrink: 0, boxShadow: 'var(--shadow-header)',
      }}>
        {/* Mobile menu button */}
        <button
          onClick={onOpenSidebar}
          className="mobile-menu-btn"
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 22, color: 'var(--text-secondary)', padding: '4px 6px', borderRadius: 6,
          }}
        >
          ☰
        </button>

        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          background: isRoom ? '#e8f0fe' : '#fff3e0',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, flexShrink: 0,
        }}>
          {isRoom ? '#' : '👤'}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="chat-header-title" style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {isRoom ? `# ${chatName}` : chatName}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 1 }}>
            {isRoom ? 'Kanal' : 'Shaxsiy xabar'}
          </div>
        </div>

        {/* Search button */}
        <button
          onClick={() => setSearch(true)}
          title="Qidirish"
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)', padding: '6px', borderRadius: 8, transition: 'background 0.12s' }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-chat)'}
          onMouseLeave={e => e.currentTarget.style.background = 'none'}
        >
          🔍
        </button>
      </div>

      {/* ── Messages area ── */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        style={{ flex: 1, overflowY: 'auto', padding: '12px 20px 8px', background: 'var(--bg-chat)', position: 'relative' }}
        onClick={() => setShowEmoji(false)}
      >
        {messages.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 10, color: 'var(--text-secondary)' }}>
            <div style={{ fontSize: 44 }}>{isRoom ? '💬' : '👋'}</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)' }}>
              {isRoom ? `#${chatName} kanaliga xush kelibsiz!` : `${chatName} bilan suhbat`}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', opacity: 0.7 }}>Birinchi xabarni yuboring</div>
          </div>
        )}

        {/* Date separators + messages */}
        {renderWithDateSeps(messages).map((item, i) => {
          if (item._sep) {
            return (
              <div key={`sep-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '18px 0 10px' }}>
                <div style={{ flex: 1, height: 1, background: 'var(--border-color)' }} />
                <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, padding: '2px 10px', background: 'var(--bg-chat)', borderRadius: 10, border: '1px solid var(--border-color)' }}>
                  {item.label}
                </span>
                <div style={{ flex: 1, height: 1, background: 'var(--border-color)' }} />
              </div>
            );
          }
          const msg     = item;
          const prev    = messages[i > 0 ? i - 1 : 0];
          const sender  = m => m.username ?? m.from;
          const grouped = prev !== msg && prev?.type !== 'system' && msg.type !== 'system' && sender(prev) === sender(msg);
          return (
            <Message
              key={msg.id ?? i}
              msg={msg}
              isMine={msg.username === username || msg.from === username}
              username={username}
              grouped={grouped}
              showReactions={isRoom}
              onReact={isRoom ? emoji => onReact({ msgId: msg.id, emoji }) : null}
              onEdit={newText => onEdit({ msgId: msg.id, room: chatName, text: newText })}
              onDelete={() => onDelete({ msgId: msg.id, room: chatName })}
              onReply={setReplyTo}
            />
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* ── Scroll FAB ── */}
      {showFab && (
        <button
          onClick={() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); setFab(false); }}
          style={{
            position: 'absolute', bottom: 90, right: 28,
            width: 38, height: 38, borderRadius: '50%',
            background: '#0084ff', color: '#fff', border: 'none',
            boxShadow: '0 4px 14px rgba(0,132,255,0.4)',
            cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 20, transition: 'transform 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
        >
          ↓
        </button>
      )}

      {/* ── Typing indicator ── */}
      <div style={{
        height: 26, padding: '0 20px',
        display: 'flex', alignItems: 'center', gap: 8,
        background: 'var(--bg-chat)', flexShrink: 0,
      }}>
        {typers.length > 0 && (
          <>
            <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
              {typers.length === 1
                ? `${typers[0]} yozmoqda...`
                : `${typers[0]} va ${typers.length - 1} kishi yozmoqda...`}
            </span>
          </>
        )}
      </div>

      {/* ── Reply bar ── */}
      {replyTo && (
        <div className="reply-bar" style={{
          padding: '8px 16px', background: 'var(--bg-input-bar)',
          borderTop: '1px solid var(--border-color)',
          display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
        }}>
          <div style={{ flex: 1, borderLeft: `3px solid ${replyTo.color ?? '#0084ff'}`, paddingLeft: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: replyTo.color ?? '#0084ff' }}>
              ↩ {replyTo.username} ga javob
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {replyTo.text}
            </div>
          </div>
          <button
            onClick={() => setReplyTo(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Input bar ── */}
      <div style={{
        padding: '10px 16px 12px',
        background: 'var(--bg-input-bar)',
        borderTop: replyTo ? 'none' : '1px solid var(--border-color)',
        flexShrink: 0,
      }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>

          {/* Emoji toggle */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); setShowEmoji(s => !s); setMedia(false); }}
              style={{
                width: 36, height: 36, borderRadius: '50%', border: 'none',
                background: showEmoji ? '#e8f0fe' : 'var(--bg-chat)',
                cursor: 'pointer', fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background 0.15s',
              }}
            >
              😊
            </button>

            {showEmoji && (
              <div
                style={{
                  position: 'absolute', bottom: 46, left: 0, background: 'var(--bg-header)',
                  border: '1px solid var(--border-color)', borderRadius: 16, padding: '10px 12px',
                  display: 'flex', flexWrap: 'wrap', gap: 4, width: 220,
                  boxShadow: '0 8px 32px rgba(0,0,0,0.14)', zIndex: 30,
                }}
                onClick={e => e.stopPropagation()}
              >
                {QUICK_EMOJIS.map(em => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => { setText(t => t + em); setShowEmoji(false); inputRef.current?.focus(); }}
                    style={{ background: 'none', border: 'none', fontSize: 26, cursor: 'pointer', padding: '4px 6px', borderRadius: 8, lineHeight: 1 }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-chat)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sticker / GIF picker */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); setMedia(s => !s); setShowEmoji(false); }}
              title="Sticker / GIF"
              style={{
                width: 36, height: 36, borderRadius: '50%', border: 'none',
                background: showMedia ? '#e8f0fe' : 'var(--bg-chat)',
                cursor: 'pointer', fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background 0.15s',
              }}
            >
              🎭
            </button>

            {showMedia && (
              <MediaPicker
                onSticker={(s) => { onSend(s, replyTo, { url: null, type: 'sticker', name: s }); setReplyTo(null); }}
                onGif={(url) => { onSend('', replyTo, { url, type: 'gif', name: 'GIF' }); setReplyTo(null); }}
                onClose={() => setMedia(false)}
              />
            )}
          </div>

          {/* File upload (image / video) */}
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*,.gif"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Rasm / Video yuklash"
            disabled={uploading}
            style={{
              width: 36, height: 36, borderRadius: '50%', border: 'none',
              background: 'var(--bg-chat)', cursor: uploading ? 'wait' : 'pointer',
              fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, transition: 'background 0.15s', opacity: uploading ? 0.5 : 1,
            }}
          >
            {uploading ? '⏳' : '📎'}
          </button>

          {/* Text input */}
          <input
            ref={inputRef}
            className="chat-input"
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={uploading ? 'Yuklanmoqda...' : isRoom ? `#${chatName} ga yozing...` : `${chatName} ga yozing...`}
            disabled={uploading}
            style={{
              flex: 1, padding: '10px 16px', borderRadius: 22,
              border: '1.5px solid var(--border-color)', fontSize: 14, outline: 'none',
              background: 'var(--bg-input)', color: 'var(--text-primary)',
              transition: 'border-color 0.15s, background 0.15s', lineHeight: 1.4,
            }}
          />

          {/* Send button */}
          <button
            type="submit"
            disabled={!text.trim() || uploading}
            style={{
              width: 42, height: 42, borderRadius: '50%', border: 'none', flexShrink: 0,
              background: text.trim() && !uploading ? '#0084ff' : 'var(--border-color)',
              color: '#fff', cursor: text.trim() && !uploading ? 'pointer' : 'default',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.2s, transform 0.1s',
              transform: text.trim() ? 'scale(1)' : 'scale(0.95)',
            }}
          >
            <SendIcon />
          </button>
        </form>
      </div>

      {showSearch && (
        <SearchModal
          onClose={() => setSearch(false)}
          onJumpRoom={(room) => { /* handled in App */ }}
        />
      )}
    </div>
  );
}

// Groups messages by date and inserts separator objects
function renderWithDateSeps(messages) {
  const result = [];
  let lastDate = null;
  messages.forEach(msg => {
    const d = msg._date ?? (msg.createdAt ? new Date(msg.createdAt).toDateString() : null);
    if (d && d !== lastDate) {
      lastDate = d;
      result.push({ _sep: true, label: formatDate(d) });
    }
    result.push(msg);
  });
  return result;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d     = new Date(dateStr);
  const today = new Date();
  const diff  = Math.floor((today - d) / 86400000);
  if (isNaN(diff)) return dateStr;
  if (diff === 0) return 'Bugun';
  if (diff === 1) return 'Kecha';
  return d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' });
}
