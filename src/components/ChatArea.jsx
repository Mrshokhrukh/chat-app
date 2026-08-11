import { useEffect, useRef, useState } from 'react';
import Message from './Message';

const QUICK_EMOJIS = ['😀', '😂', '❤️', '👍', '🔥', '🎉', '👏', '😍'];

const SendIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
);

export default function ChatArea({ activeChat, messages, username, typing, onSend, onReact, onTypingStart, onTypingStop }) {
  const [text, setText]           = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);
  const timerRef  = useRef(null);

  const isRoom   = activeChat.startsWith('room:');
  const chatName = isRoom ? activeChat.slice(5) : activeChat.slice(3);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    setText('');
    setShowEmoji(false);
    clearTimeout(timerRef.current);
    inputRef.current?.focus();
  }, [activeChat]);

  const handleChange = (e) => {
    setText(e.target.value);
    onTypingStart();
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(onTypingStop, 1500);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
    clearTimeout(timerRef.current);
    onTypingStop();
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { handleSubmit(e); }
    if (e.key === 'Escape') setShowEmoji(false);
  };

  const typers = typing.filter(u => u !== username);
  const canSend = text.trim().length > 0;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* ── Header ── */}
      <div style={{
        padding: '0 20px', height: 56, display: 'flex', alignItems: 'center', gap: 12,
        background: '#fff', borderBottom: '1px solid #ebebeb', flexShrink: 0,
        boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          background: isRoom ? '#e8f0fe' : '#fff3e0',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, flexShrink: 0,
        }}>
          {isRoom ? '#' : '👤'}
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#111', lineHeight: 1.2 }}>
            {isRoom ? `# ${chatName}` : chatName}
          </div>
          <div style={{ fontSize: 12, color: '#aaa', marginTop: 1 }}>
            {isRoom ? 'Umumiy kanal' : 'Shaxsiy xabar'}
          </div>
        </div>
      </div>

      {/* ── Messages area ── */}
      <div
        style={{ flex: 1, overflowY: 'auto', padding: '12px 20px 8px', background: '#f0f2f5' }}
        onClick={() => setShowEmoji(false)}
      >
        {messages.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 10, color: '#aaa' }}>
            <div style={{ fontSize: 44 }}>{isRoom ? '💬' : '👋'}</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#999' }}>
              {isRoom ? `#${chatName} kanaliga xush kelibsiz!` : `${chatName} bilan suhbat`}
            </div>
            <div style={{ fontSize: 13, color: '#bbb' }}>Birinchi xabarni yuboring</div>
          </div>
        )}

        {messages.map((msg, i) => {
          const prev   = messages[i - 1];
          const sender = m => m.username ?? m.from;
          const grouped = prev && prev.type !== 'system' && msg.type !== 'system' && sender(prev) === sender(msg);
          return (
            <Message
              key={msg.id ?? i}
              msg={msg}
              isMine={msg.username === username || msg.from === username}
              username={username}
              grouped={grouped}
              showReactions={isRoom}
              onReact={isRoom ? emoji => onReact({ msgId: msg.id, emoji }) : null}
            />
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* ── Typing indicator ── */}
      <div style={{
        height: 28, padding: '0 20px',
        display: 'flex', alignItems: 'center', gap: 8,
        background: '#f0f2f5', flexShrink: 0,
      }}>
        {typers.length > 0 && (
          <>
            <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
            <span style={{ fontSize: 12, color: '#888', fontStyle: 'italic' }}>
              {typers.length === 1
                ? `${typers[0]} yozmoqda...`
                : `${typers[0]} va ${typers.length - 1} kishi yozmoqda...`}
            </span>
          </>
        )}
      </div>

      {/* ── Input bar ── */}
      <div style={{
        padding: '10px 16px 12px',
        background: '#fff',
        borderTop: '1px solid #ebebeb',
        flexShrink: 0,
      }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>

          {/* Emoji toggle */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); setShowEmoji(s => !s); }}
              style={{
                width: 38, height: 38, borderRadius: '50%', border: 'none',
                background: showEmoji ? '#e8f0fe' : '#f0f2f5',
                cursor: 'pointer', fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, transition: 'background 0.15s',
              }}
            >
              😊
            </button>

            {/* Emoji picker */}
            {showEmoji && (
              <div
                style={{
                  position: 'absolute', bottom: 46, left: 0, background: '#fff',
                  border: '1px solid #e8e8e8', borderRadius: 16, padding: '10px 12px',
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
                    onMouseEnter={e => e.currentTarget.style.background = '#f0f2f5'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Text input */}
          <input
            ref={inputRef}
            className="chat-input"
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={isRoom ? `#${chatName} ga yozing...` : `${chatName} ga yozing...`}
            style={{
              flex: 1, padding: '10px 16px', borderRadius: 22,
              border: '1.5px solid #e8e8e8', fontSize: 14, outline: 'none',
              background: '#f7f8fa', transition: 'border-color 0.15s, background 0.15s',
              lineHeight: 1.4,
            }}
          />

          {/* Send button */}
          <button
            type="submit"
            disabled={!canSend}
            style={{
              width: 42, height: 42, borderRadius: '50%', border: 'none', flexShrink: 0,
              background: canSend ? '#0084ff' : '#d8e0eb',
              color: '#fff', cursor: canSend ? 'pointer' : 'default',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.2s, transform 0.1s',
              transform: canSend ? 'scale(1)' : 'scale(0.95)',
            }}
          >
            <SendIcon />
          </button>
        </form>
      </div>
    </div>
  );
}
