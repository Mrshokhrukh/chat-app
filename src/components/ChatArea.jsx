import { useCallback, useEffect, useRef, useState } from 'react';
import Message from './Message';
import SearchModal from './SearchModal';
import MediaPicker from './MediaPicker';

const QUICK_EMOJIS = ['😀', '😂', '❤️', '👍', '🔥', '🎉', '👏', '😍'];

// Compress image via canvas — reduces large photos to ~200-500 KB base64
function compressToBase64(file, maxDim = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) { height = Math.round(height * maxDim / width);  width = maxDim; }
        else                { width  = Math.round(width  * maxDim / height); height = maxDim; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = objUrl;
  });
}

const SendIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
);

export default function ChatArea({
  activeChat, messages, username, typing,
  onSend, onReact, onTypingStart, onTypingStop,
  onEdit, onDelete, onOpenSidebar, onJumpToMsg,
  scrollToMsgId, onClearScrollTarget,
}) {
  const [text, setText]           = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showMedia, setMedia]     = useState(false);
  const [showSearch, setSearch]   = useState(false);
  const [replyTo, setReplyTo]     = useState(null);
  const [showFab, setFab]         = useState(false);
  // pending image: { previewUrl (objectURL), dataUrl (base64 or null while compressing), name, type }
  const [pendingImg, setPendingImg] = useState(null);

  const bottomRef     = useRef(null);
  const inputRef      = useRef(null);
  const timerRef      = useRef(null);
  const scrollRef     = useRef(null);
  const fileRef       = useRef(null);
  const compressingRef = useRef(false);

  const isRoom   = activeChat.startsWith('room:');
  const chatName = isRoom ? activeChat.slice(5) : activeChat.slice(3);

  // ── Scroll helpers ───────────────────────────────────────────────
  const scrollToMsg = useCallback((msgId) => {
    if (!msgId) return;
    const el = document.getElementById(`msg-${msgId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.style.transition = 'background 0.25s';
    el.style.borderRadius = '12px';
    el.style.background = 'rgba(0,132,255,0.13)';
    setTimeout(() => { el.style.background = ''; }, 1600);
  }, []);

  // Scroll to bottom when new message arrives (if already near bottom)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    if (near) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    else setFab(true);
  }, [messages]);

  // Scroll to target message (from search jump or reply click)
  useEffect(() => {
    if (!scrollToMsgId) return;
    // Wait a tick for the DOM to update after room history loads
    const id = scrollToMsgId;
    const attempt = (tries = 0) => {
      const el = document.getElementById(`msg-${id}`);
      if (el) {
        scrollToMsg(id);
        onClearScrollTarget?.();
      } else if (tries < 10) {
        setTimeout(() => attempt(tries + 1), 120);
      }
    };
    setTimeout(() => attempt(), 50);
  }, [scrollToMsgId, messages, scrollToMsg, onClearScrollTarget]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setFab(el.scrollHeight - el.scrollTop - el.clientHeight > 140);
  };

  // Reset on chat switch — also release any pending image preview
  useEffect(() => {
    if (pendingImg?.previewUrl) URL.revokeObjectURL(pendingImg.previewUrl);
    setPendingImg(null);
    setText('');
    setShowEmoji(false);
    setMedia(false);
    setReplyTo(null);
    setFab(false);
    clearTimeout(timerRef.current);
    inputRef.current?.focus();
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'instant' }), 60);
  }, [activeChat]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clipboard paste → image preview
  useEffect(() => {
    const handler = (e) => {
      const items = Array.from(e.clipboardData?.items ?? []);
      const imgItem = items.find(it => it.type.startsWith('image'));
      if (!imgItem) return;
      e.preventDefault();
      const file = imgItem.getAsFile();
      if (file) queueImagePreview(file);
    };
    window.addEventListener('paste', handler);
    return () => window.removeEventListener('paste', handler);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Stage an image for preview + background compression
  const queueImagePreview = async (file) => {
    if (file.size > 20 * 1024 * 1024) { alert('Rasm 20MB dan katta'); return; }
    const previewUrl = URL.createObjectURL(file);
    const type = file.type.startsWith('video') ? 'video' : 'image';
    // Show preview immediately
    setPendingImg({ previewUrl, dataUrl: null, name: file.name, type });
    compressingRef.current = true;
    try {
      const dataUrl = type === 'image'
        ? await compressToBase64(file)
        : await new Promise((res, rej) => { const r = new FileReader(); r.onload = e => res(e.target.result); r.onerror = rej; r.readAsDataURL(file); });
      setPendingImg(prev => prev ? { ...prev, dataUrl } : null);
    } catch { setPendingImg(null); URL.revokeObjectURL(previewUrl); }
    compressingRef.current = false;
  };

  const cancelPendingImg = () => {
    if (pendingImg?.previewUrl) URL.revokeObjectURL(pendingImg.previewUrl);
    setPendingImg(null);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) queueImagePreview(file);
    e.target.value = '';
  };

  const handleChange = (e) => {
    setText(e.target.value);
    onTypingStart();
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(onTypingStop, 1500);
  };

  const handleSubmit = (e) => {
    e?.preventDefault();

    // Send pending image (possibly still compressing)
    if (pendingImg) {
      if (!pendingImg.dataUrl) return; // still compressing — wait
      onSend(text.trim(), replyTo, { url: pendingImg.dataUrl, type: pendingImg.type, name: pendingImg.name });
      URL.revokeObjectURL(pendingImg.previewUrl);
      setPendingImg(null);
      setText('');
      setReplyTo(null);
      inputRef.current?.focus();
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
      return;
    }

    if (!text.trim()) return;
    onSend(text.trim(), replyTo, null);
    setText('');
    setReplyTo(null);
    clearTimeout(timerRef.current);
    onTypingStop();
    inputRef.current?.focus();
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
    if (e.key === 'Escape') { setShowEmoji(false); setMedia(false); setReplyTo(null); }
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
        <button
          onClick={onOpenSidebar}
          className="mobile-menu-btn"
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: 'var(--text-secondary)', padding: '4px 6px', borderRadius: 6 }}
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
          <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {isRoom ? `# ${chatName}` : chatName}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 1 }}>
            {isRoom ? 'Kanal' : 'Shaxsiy xabar'}
          </div>
        </div>

        <button
          onClick={() => setSearch(true)}
          title="Qidirish (Ctrl+F)"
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
        style={{ flex: 1, overflowY: 'auto', padding: '12px 20px 8px', background: 'var(--bg-chat)' }}
        onClick={() => { setShowEmoji(false); setMedia(false); }}
      >
        {messages.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 10 }}>
            <div style={{ fontSize: 44 }}>{isRoom ? '💬' : '👋'}</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)' }}>
              {isRoom ? `#${chatName} kanaliga xush kelibsiz!` : `${chatName} bilan suhbat`}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', opacity: 0.7 }}>Birinchi xabarni yuboring</div>
          </div>
        )}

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
          const msg    = item;
          const prev   = messages[i > 0 ? i - 1 : 0];
          const sender = m => m.username ?? m.from;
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
              onScrollToMsg={scrollToMsg}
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
            position: 'absolute', bottom: 90, right: 24,
            width: 38, height: 38, borderRadius: '50%',
            background: '#0084ff', color: '#fff', border: 'none',
            boxShadow: '0 4px 14px rgba(0,132,255,0.4)',
            cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 20, transition: 'transform 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
        >
          ↓
        </button>
      )}

      {/* ── Typing indicator ── */}
      <div style={{ height: 26, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-chat)', flexShrink: 0 }}>
        {typers.length > 0 && (
          <>
            <div style={{ display: 'flex', gap: 3 }}>
              <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
              {typers.length === 1 ? `${typers[0]} yozmoqda...` : `${typers[0]} va ${typers.length - 1} kishi yozmoqda...`}
            </span>
          </>
        )}
      </div>

      {/* ── Image preview bar ── */}
      {pendingImg && (
        <div style={{ padding: '8px 16px', background: 'var(--bg-input-bar)', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            {pendingImg.type === 'video' ? (
              <video src={pendingImg.previewUrl} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} />
            ) : (
              <img src={pendingImg.previewUrl} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8 }} />
            )}
            {!pendingImg.dataUrl && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ display: 'flex', gap: 3 }}>
                  <span className="typing-dot" style={{ background: '#fff' }} />
                  <span className="typing-dot" style={{ background: '#fff' }} />
                  <span className="typing-dot" style={{ background: '#fff' }} />
                </div>
              </div>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {pendingImg.name}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
              {pendingImg.dataUrl ? 'Yuborishga tayyor' : 'Siqilmoqda...'}
            </div>
          </div>
          <button onClick={cancelPendingImg} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)', flexShrink: 0 }}>✕</button>
        </div>
      )}

      {/* ── Reply bar ── */}
      {replyTo && (
        <div
          className="reply-bar"
          style={{ padding: '8px 16px', background: 'var(--bg-input-bar)', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}
        >
          <div style={{ flex: 1, borderLeft: `3px solid ${replyTo.color ?? '#0084ff'}`, paddingLeft: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: replyTo.color ?? '#0084ff' }}>↩ {replyTo.username} ga javob</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {replyTo.text}
            </div>
          </div>
          <button onClick={() => setReplyTo(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)' }}>✕</button>
        </div>
      )}

      {/* ── Input bar ── */}
      <div style={{ padding: '10px 16px 12px', background: 'var(--bg-input-bar)', borderTop: replyTo ? 'none' : '1px solid var(--border-color)', flexShrink: 0 }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>

          {/* Emoji button */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <button type="button" onClick={e => { e.stopPropagation(); setShowEmoji(s => !s); setMedia(false); }}
              style={{ width: 36, height: 36, borderRadius: '50%', border: 'none', background: showEmoji ? '#e8f0fe' : 'var(--bg-chat)', cursor: 'pointer', fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.15s' }}>
              😊
            </button>
            {showEmoji && (
              <div style={{ position: 'absolute', bottom: 46, left: 0, background: 'var(--bg-header)', border: '1px solid var(--border-color)', borderRadius: 16, padding: '10px 12px', display: 'flex', flexWrap: 'wrap', gap: 4, width: 220, boxShadow: '0 8px 32px rgba(0,0,0,0.14)', zIndex: 30 }}
                onClick={e => e.stopPropagation()}>
                {QUICK_EMOJIS.map(em => (
                  <button key={em} type="button"
                    onClick={() => { setText(t => t + em); setShowEmoji(false); inputRef.current?.focus(); }}
                    style={{ background: 'none', border: 'none', fontSize: 26, cursor: 'pointer', padding: '4px 6px', borderRadius: 8, lineHeight: 1 }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-chat)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                    {em}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sticker / GIF button */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <button type="button" onClick={e => { e.stopPropagation(); setMedia(s => !s); setShowEmoji(false); }}
              title="Sticker / GIF"
              style={{ width: 36, height: 36, borderRadius: '50%', border: 'none', background: showMedia ? '#e8f0fe' : 'var(--bg-chat)', cursor: 'pointer', fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.15s' }}>
              🎭
            </button>
            {showMedia && (
              <MediaPicker
                onSticker={(s) => {
                  onSend('', replyTo, { url: null, type: 'sticker', name: s });
                  setReplyTo(null);
                  setMedia(false);
                }}
                onGif={(url) => {
                  onSend('', replyTo, { url, type: 'gif', name: 'GIF' });
                  setReplyTo(null);
                  setMedia(false);
                }}
                onClose={() => setMedia(false)}
              />
            )}
          </div>

          {/* File upload button */}
          <input ref={fileRef} type="file" accept="image/*,video/*" onChange={handleFileSelect} style={{ display: 'none' }} />
          <button type="button" onClick={() => fileRef.current?.click()} title="Rasm / Video (Ctrl+V paste ham ishlaydi)"
            style={{ width: 36, height: 36, borderRadius: '50%', border: 'none', background: pendingImg ? '#e8f0fe' : 'var(--bg-chat)', cursor: 'pointer', fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            📎
          </button>

          {/* Text input */}
          <input
            ref={inputRef}
            className="chat-input"
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={pendingImg ? (pendingImg.dataUrl ? 'Izoh qo\'shing (ixtiyoriy)...' : 'Siqilmoqda...') : isRoom ? `#${chatName} ga yozing...` : `${chatName} ga yozing...`}
            style={{ flex: 1, padding: '10px 16px', borderRadius: 22, border: '1.5px solid var(--border-color)', fontSize: 14, outline: 'none', background: 'var(--bg-input)', color: 'var(--text-primary)', transition: 'border-color 0.15s', lineHeight: 1.4 }}
          />

          {/* Send button — active when text OR ready image */}
          {(() => {
            const canSend = (text.trim() || (pendingImg?.dataUrl)) && !compressingRef.current;
            return (
              <button type="submit" disabled={!canSend}
                style={{ width: 42, height: 42, borderRadius: '50%', border: 'none', flexShrink: 0, background: canSend ? '#0084ff' : 'var(--border-color)', color: '#fff', cursor: canSend ? 'pointer' : 'default', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s, transform 0.1s', transform: canSend ? 'scale(1)' : 'scale(0.95)' }}>
                {pendingImg && !pendingImg.dataUrl ? '⏳' : <SendIcon />}
              </button>
            );
          })()}
        </form>
      </div>

      {showSearch && (
        <SearchModal
          onClose={() => setSearch(false)}
          onJumpRoom={(room, msgId) => {
            onJumpToMsg?.(room, msgId);
            setSearch(false);
          }}
        />
      )}
    </div>
  );
}

function renderWithDateSeps(messages) {
  const result = [];
  let lastDate = null;
  messages.forEach(msg => {
    const d = msg.createdAt ? new Date(msg.createdAt).toDateString() : null;
    if (d && d !== lastDate) {
      lastDate = d;
      result.push({ _sep: true, label: formatDate(d) });
    }
    result.push(msg);
  });
  return result;
}

function formatDate(dateStr) {
  const d    = new Date(dateStr);
  const today = new Date();
  const diff  = Math.floor((today - d) / 86400000);
  if (isNaN(diff)) return '';
  if (diff === 0) return 'Bugun';
  if (diff === 1) return 'Kecha';
  return d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long', year: 'numeric' });
}
