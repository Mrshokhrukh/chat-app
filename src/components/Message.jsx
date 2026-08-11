import { useState } from 'react';

const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🎉'];

function Avatar({ name, color }) {
  return (
    <div style={{
      width: 34, height: 34, borderRadius: '50%', background: color,
      color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: '700', fontSize: 13, flexShrink: 0, userSelect: 'none',
    }}>
      {name[0].toUpperCase()}
    </div>
  );
}

function ReactionBar({ onReact }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #e8e8e8', borderRadius: '22px',
      padding: '4px 8px', display: 'flex', gap: '2px',
      boxShadow: '0 4px 18px rgba(0,0,0,0.13)', zIndex: 20,
    }}>
      {REACTIONS.map(em => (
        <button
          key={em}
          onClick={e => { e.stopPropagation(); onReact(em); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, padding: '2px 4px', borderRadius: 6, lineHeight: 1, transition: 'transform 0.1s' }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.25)'; e.currentTarget.style.background = '#f0f2f5'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.background = 'none'; }}
        >
          {em}
        </button>
      ))}
    </div>
  );
}

export default function Message({ msg, isMine, username, grouped, showReactions, onReact }) {
  const [hovered, setHovered] = useState(false);

  if (msg.type === 'system') {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0' }}>
        <span style={{ background: 'rgba(0,0,0,0.055)', color: '#888', fontSize: 12, padding: '4px 14px', borderRadius: 12, userSelect: 'none' }}>
          {msg.text}
        </span>
      </div>
    );
  }

  const name  = msg.username ?? msg.from;
  const color = msg.color ?? msg.fromColor ?? '#999';
  const hasReactions = msg.reactions && Object.keys(msg.reactions).length > 0;

  const radius = grouped
    ? '18px'
    : isMine
      ? '18px 18px 4px 18px'
      : '18px 18px 18px 4px';

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        flexDirection: 'row',
        justifyContent: isMine ? 'flex-end' : 'flex-start',
        alignItems: 'flex-end',
        gap: 8,
        marginTop: grouped ? 2 : 14,
        position: 'relative',
      }}
    >
      {/* Avatar — only for others */}
      {!isMine && (
        <div style={{ width: 34, flexShrink: 0 }}>
          {!grouped && <Avatar name={name} color={color} />}
        </div>
      )}

      {/* Bubble column */}
      <div style={{ maxWidth: '65%', display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start' }}>

        {/* Sender name (others only, not grouped) */}
        {!isMine && !grouped && (
          <span style={{ fontSize: 12, fontWeight: 600, color, marginBottom: 4, paddingLeft: 2 }}>
            {name}
          </span>
        )}

        {/* Bubble */}
        <div style={{
          background: isMine ? '#0084ff' : '#fff',
          color: isMine ? '#fff' : '#111',
          padding: '10px 14px',
          borderRadius: radius,
          fontSize: 14,
          lineHeight: 1.55,
          wordBreak: 'break-word',
          boxShadow: isMine
            ? '0 2px 8px rgba(0,132,255,0.25)'
            : '0 1px 3px rgba(0,0,0,0.08)',
          border: isMine ? 'none' : '1px solid #ebebeb',
        }}>
          {msg.text}
        </div>

        {/* Time */}
        <span style={{ fontSize: 11, color: '#bbb', marginTop: 4, paddingLeft: isMine ? 0 : 2, paddingRight: isMine ? 2 : 0 }}>
          {msg.time}
        </span>

        {/* Reactions display */}
        {hasReactions && (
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
                    border: `1.5px solid ${mine ? '#0084ff' : '#e0e0e0'}`,
                    background: mine ? '#e8f4ff' : '#f5f5f5', fontSize: 13,
                    transition: 'all 0.1s',
                  }}
                >
                  <span>{emoji}</span>
                  <span style={{ fontWeight: 600, fontSize: 12, color: mine ? '#0084ff' : '#777' }}>
                    {reactors.length}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Reaction picker on hover */}
      {hovered && showReactions && onReact && (
        <div style={{
          position: 'absolute',
          top: -44,
          ...(isMine ? { right: 0 } : { left: 42 }),
        }}>
          <ReactionBar onReact={onReact} />
        </div>
      )}
    </div>
  );
}
