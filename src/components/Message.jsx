import { useEffect, useRef, useState } from 'react';

const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🎉'];
const IMAGE_RE  = /https?:\/\/\S+\.(?:png|jpe?g|gif|webp|svg)(\?\S*)?/i;

function Avatar({ name, color }) {
  return (
    <div style={{
      width: 34, height: 34, borderRadius: '50%', background: color,
      color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 700, fontSize: 13, flexShrink: 0, userSelect: 'none',
    }}>
      {name[0].toUpperCase()}
    </div>
  );
}

function ReactionBar({ onReact }) {
  return (
    <div style={{
      background: 'var(--bg-header)', border: '1px solid var(--border-color)',
      borderRadius: 22, padding: '4px 8px', display: 'flex', gap: 2,
      boxShadow: '0 4px 18px rgba(0,0,0,0.13)', zIndex: 20,
    }}>
      {REACTIONS.map(em => (
        <button
          key={em}
          onClick={e => { e.stopPropagation(); onReact(em); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, padding: '2px 4px', borderRadius: 6, lineHeight: 1, transition: 'transform 0.1s' }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.25)'; e.currentTarget.style.background = 'var(--bg-chat)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.background = 'none'; }}
        >
          {em}
        </button>
      ))}
    </div>
  );
}

// CtxMenu is rendered INSIDE the action-wrapper so it positions relative to it
function CtxMenu({ isMine, onEdit, onDelete, onReply, onCopy, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const items = [
    { label: '↩ Javob', action: onReply },
    { label: '📋 Nusxa', action: onCopy },
    ...(isMine ? [
      { label: '✏️ Tahrirlash', action: onEdit },
      { label: '🗑️ O\'chirish', action: onDelete, danger: true },
    ] : []),
  ];

  return (
    <div
      ref={ref}
      className="ctx-menu"
      style={{
        position: 'absolute',
        bottom: 'calc(100% + 6px)',
        // For mine (button on LEFT of bubble): open menu to the right
        // For others (button on RIGHT of bubble): open menu to the left
        ...(isMine ? { left: 0 } : { right: 0 }),
        background: 'var(--bg-header)', border: '1px solid var(--border-color)',
        borderRadius: 10, boxShadow: '0 6px 24px rgba(0,0,0,0.16)',
        zIndex: 30, minWidth: 150, overflow: 'hidden',
      }}
    >
      {items.map(item => (
        <button
          key={item.label}
          onClick={e => { e.stopPropagation(); item.action(); onClose(); }}
          style={{
            display: 'block', width: '100%', padding: '9px 14px', textAlign: 'left',
            background: 'none', border: 'none', cursor: 'pointer', fontSize: 13,
            color: item.danger ? '#e74c3c' : 'var(--text-primary)',
            transition: 'background 0.1s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-chat)'}
          onMouseLeave={e => e.currentTarget.style.background = 'none'}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function ReplyPreview({ replyTo, onScrollToMsg }) {
  return (
    <div
      onClick={() => onScrollToMsg?.(replyTo.msgId)}
      style={{
        borderLeft: `3px solid ${replyTo.color ?? '#0084ff'}`,
        paddingLeft: 8, marginBottom: 6, opacity: 0.85,
        cursor: onScrollToMsg ? 'pointer' : 'default',
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 700, color: replyTo.color ?? '#0084ff' }}>
        {replyTo.username}
      </div>
      <div style={{ fontSize: 12, color: 'inherit', opacity: 0.8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>
        {replyTo.text}
      </div>
    </div>
  );
}

function ImagePreview({ url }) {
  const [ok, setOk] = useState(true);
  if (!ok) return null;
  return (
    <img
      src={url} alt=""
      onError={() => setOk(false)}
      style={{ display: 'block', marginTop: 6, borderRadius: 10, maxWidth: '100%', maxHeight: 280, objectFit: 'cover', cursor: 'pointer' }}
      onClick={() => window.open(url, '_blank')}
    />
  );
}

function Attachment({ attachment }) {
  if (!attachment) return null;
  const { type, url, name } = attachment;
  if (type === 'sticker') return <span style={{ fontSize: 48, lineHeight: 1.2, display: 'block' }}>{name}</span>;
  if (type === 'image' || type === 'gif') {
    return (
      <div style={{ marginTop: 4 }}>
        <img src={url} alt={name ?? ''} style={{ display: 'block', borderRadius: 10, maxWidth: '100%', maxHeight: 280, objectFit: 'cover', cursor: 'pointer' }} onClick={() => window.open(url, '_blank')} />
      </div>
    );
  }
  if (type === 'video') {
    return <video src={url} controls style={{ display: 'block', marginTop: 4, borderRadius: 10, maxWidth: '100%', maxHeight: 280 }} />;
  }
  return <a href={url} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 13, color: '#0084ff' }}>📎 {name}</a>;
}

// Action wrapper — always in DOM to avoid layout shift, visibility toggled
function ActionWrapper({ visible, isMine, showReactions, onReact, onCtxToggle, showCtx, ctxProps }) {
  return (
    <div style={{
      visibility: visible ? 'visible' : 'hidden',
      display: 'flex', alignItems: 'flex-end', gap: 4,
      flexShrink: 0, position: 'relative', alignSelf: 'flex-end',
    }}>
      {/* Reaction bar — absolutely above this wrapper */}
      {visible && showReactions && onReact && (
        <div style={{ position: 'absolute', bottom: 'calc(100% + 4px)', ...(isMine ? { right: 0 } : { left: 0 }), zIndex: 20 }}>
          <ReactionBar onReact={onReact} />
        </div>
      )}

      {/* ··· button */}
      <button
        onClick={e => { e.stopPropagation(); onCtxToggle(); }}
        style={{
          width: 28, height: 28, borderRadius: '50%', border: 'none',
          background: 'var(--bg-header)', boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
          cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--text-secondary)', transition: 'background 0.1s', flexShrink: 0,
        }}
      >
        ···
      </button>

      {/* Context menu — child of this wrapper, positions relative to it */}
      {showCtx && <CtxMenu isMine={isMine} {...ctxProps} />}
    </div>
  );
}

export default function Message({ msg, isMine, username, grouped, showReactions, onReact, onEdit, onDelete, onReply, onScrollToMsg }) {
  const [hovered, setHovered]   = useState(false);
  const [showCtx, setShowCtx]   = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editText, setEditText] = useState('');
  const editRef = useRef(null);

  useEffect(() => { if (editMode) editRef.current?.focus(); }, [editMode]);

  if (msg.type === 'system') {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0' }}>
        <span style={{ background: 'rgba(0,0,0,0.055)', color: 'var(--text-secondary)', fontSize: 12, padding: '4px 14px', borderRadius: 12, userSelect: 'none' }}>
          {msg.text}
        </span>
      </div>
    );
  }

  if (msg.deleted) {
    return (
      <div style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginTop: grouped ? 2 : 14 }}>
        <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontStyle: 'italic', padding: '6px 12px', background: 'var(--bg-chat)', borderRadius: 12, border: '1px dashed var(--border-color)' }}>
          Xabar o'chirildi
        </span>
      </div>
    );
  }

  const name       = msg.username ?? msg.from;
  const color      = msg.color ?? msg.fromColor ?? '#999';
  const hasRxns    = msg.reactions && Object.keys(msg.reactions).length > 0;
  const imageUrl   = IMAGE_RE.exec(msg.text)?.[0];
  const attachment = msg.attachment ?? null;
  const isSticker  = attachment?.type === 'sticker';
  const mediaOnly  = attachment && !msg.text?.trim();

  const radius = grouped ? '18px' : isMine ? '18px 18px 4px 18px' : '18px 18px 18px 4px';

  const startEdit = () => { setEditText(msg.text); setEditMode(true); };
  const submitEdit = () => {
    if (editText.trim() && editText.trim() !== msg.text) onEdit(editText.trim());
    setEditMode(false);
  };

  const ctxProps = {
    onEdit:   startEdit,
    onDelete: () => onDelete?.(),
    onReply:  () => onReply?.({ msgId: msg.id, username: name, text: msg.text, color }),
    onCopy:   () => navigator.clipboard.writeText(msg.text ?? ''),
    onClose:  () => setShowCtx(false),
  };

  const actionVisible = hovered && !editMode;

  return (
    <div
      id={`msg-${msg.id}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setShowCtx(false); }}
      style={{
        display: 'flex',
        justifyContent: isMine ? 'flex-end' : 'flex-start',
        alignItems: 'flex-end',
        gap: 8,
        marginTop: grouped ? 2 : 14,
      }}
    >
      {/* Avatar — others only */}
      {!isMine && (
        <div style={{ width: 34, flexShrink: 0 }}>
          {!grouped && <Avatar name={name} color={color} />}
        </div>
      )}

      {/* Action wrapper LEFT of bubble — for own messages */}
      {isMine && (
        <ActionWrapper
          visible={actionVisible}
          isMine
          showReactions={showReactions}
          onReact={onReact}
          onCtxToggle={() => setShowCtx(s => !s)}
          showCtx={showCtx}
          ctxProps={ctxProps}
        />
      )}

      {/* Bubble column */}
      <div className="msg-bubble" style={{ maxWidth: '65%', display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start' }}>

        {!isMine && !grouped && (
          <span style={{ fontSize: 12, fontWeight: 600, color, marginBottom: 4, paddingLeft: 2 }}>
            {name}
          </span>
        )}

        {/* Sticker — no bubble wrapper */}
        {isSticker ? (
          <Attachment attachment={attachment} />
        ) : (
          <div style={{
            background: isMine ? 'var(--bg-bubble-mine)' : 'var(--bg-bubble-other)',
            color: isMine ? 'var(--text-bubble-mine)' : 'var(--text-bubble-other)',
            padding: mediaOnly ? '6px' : '10px 14px',
            borderRadius: radius, fontSize: 14, lineHeight: 1.55, wordBreak: 'break-word',
            boxShadow: isMine ? '0 2px 8px rgba(0,132,255,0.25)' : '0 1px 3px rgba(0,0,0,0.08)',
            border: isMine ? 'none' : '1px solid var(--border-color)',
          }}>
            {msg.replyTo && <ReplyPreview replyTo={msg.replyTo} onScrollToMsg={onScrollToMsg} />}

            {editMode ? (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  ref={editRef}
                  value={editText}
                  onChange={e => setEditText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') submitEdit(); if (e.key === 'Escape') setEditMode(false); }}
                  style={{ flex: 1, background: 'rgba(255,255,255,0.2)', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.5)', color: 'inherit', fontSize: 14, outline: 'none', padding: '2px 4px' }}
                />
                <button onClick={submitEdit} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: 13, opacity: 0.9 }}>✓</button>
                <button onClick={() => setEditMode(false)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: 13, opacity: 0.7 }}>✕</button>
              </div>
            ) : (
              msg.text && <span>{msg.text}</span>
            )}

            {imageUrl && !editMode && !attachment && <ImagePreview url={imageUrl} />}
            {attachment && !isSticker && <Attachment attachment={attachment} />}
          </div>
        )}

        {/* Time + edited */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4, paddingLeft: isMine ? 0 : 2, paddingRight: isMine ? 2 : 0 }}>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{msg.time}</span>
          {msg.edited && <span style={{ fontSize: 10, color: 'var(--text-secondary)', fontStyle: 'italic' }}>tahrirlandi</span>}
        </div>

        {/* Reactions */}
        {hasRxns && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
            {Object.entries(msg.reactions).map(([emoji, reactors]) => {
              const mine = reactors.includes(username);
              return (
                <button
                  key={emoji}
                  onClick={() => onReact?.(emoji)}
                  title={reactors.join(', ')}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 3,
                    padding: '3px 8px', borderRadius: 12, cursor: 'pointer',
                    border: `1.5px solid ${mine ? '#0084ff' : 'var(--border-color)'}`,
                    background: mine ? '#e8f4ff' : 'var(--bg-chat)', fontSize: 13,
                    transition: 'all 0.1s', color: 'var(--text-primary)',
                  }}
                >
                  <span>{emoji}</span>
                  <span style={{ fontWeight: 600, fontSize: 12, color: mine ? '#0084ff' : 'var(--text-secondary)' }}>
                    {reactors.length}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Action wrapper RIGHT of bubble — for others' messages */}
      {!isMine && (
        <ActionWrapper
          visible={actionVisible}
          isMine={false}
          showReactions={showReactions}
          onReact={onReact}
          onCtxToggle={() => setShowCtx(s => !s)}
          showCtx={showCtx}
          ctxProps={ctxProps}
        />
      )}
    </div>
  );
}
