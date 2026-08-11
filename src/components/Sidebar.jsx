import { useRef, useState } from 'react';

function Avatar({ name, color, size = 30 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', background: color,
      color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 700, fontSize: size * 0.42, flexShrink: 0, userSelect: 'none',
    }}>
      {name[0].toUpperCase()}
    </div>
  );
}

function Badge({ count }) {
  return (
    <span style={{
      background: '#e74c3c', color: '#fff', borderRadius: 10,
      padding: '2px 7px', fontSize: 11, fontWeight: 700, minWidth: 20, textAlign: 'center',
    }}>
      {count > 99 ? '99+' : count}
    </span>
  );
}

export default function Sidebar({ rooms, users, activeChat, unread, username, onSelectRoom, onSelectUser, onCreateRoom, onLogout }) {
  const [showInput, setShowInput] = useState(false);
  const [newRoom, setNewRoom]     = useState('');
  const [hoveredRow, setHoveredRow] = useState(null);
  const inputRef = useRef(null);

  const openInput = () => {
    setShowInput(true);
    setTimeout(() => inputRef.current?.focus(), 40);
  };

  const submitRoom = (e) => {
    e.preventDefault();
    if (newRoom.trim()) { onCreateRoom(newRoom.trim()); setNewRoom(''); setShowInput(false); }
  };

  return (
    <div style={{ width: 250, background: '#1a2332', color: '#c8d1da', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>

      {/* Brand */}
      <div style={{ padding: '18px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ fontWeight: 800, fontSize: 16, color: '#fff', letterSpacing: '-0.4px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 20 }}>💬</span>
          ChatApp
        </div>
        <div style={{ fontSize: 12, color: '#5a6980', marginTop: 2 }}>Real-time messaging</div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 0 16px' }}>

        {/* ── CHANNELS ── */}
        <div style={{ padding: '0 10px', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 6px 6px', marginBottom: 2 }}>
            <span style={label}>Kanallar</span>
            <button
              onClick={openInput}
              title="Yangi kanal"
              style={{ background: 'none', border: 'none', color: '#5a6980', cursor: 'pointer', fontSize: 20, lineHeight: 1, padding: '0 2px', borderRadius: 4, transition: 'color 0.15s' }}
              onMouseEnter={e => e.currentTarget.style.color = '#9bb0cc'}
              onMouseLeave={e => e.currentTarget.style.color = '#5a6980'}
            >
              +
            </button>
          </div>

          {showInput && (
            <form onSubmit={submitRoom} style={{ marginBottom: 6 }}>
              <input
                ref={inputRef}
                value={newRoom}
                onChange={e => setNewRoom(e.target.value)}
                onKeyDown={e => e.key === 'Escape' && (setShowInput(false), setNewRoom(''))}
                onBlur={() => { if (!newRoom.trim()) { setShowInput(false); } }}
                placeholder="kanal-nomi"
                style={{
                  width: '100%', padding: '7px 12px',
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </form>
          )}

          {rooms.map(room => {
            const key    = `room:${room}`;
            const active = activeChat === key;
            const count  = unread[key] ?? 0;
            const hov    = hoveredRow === key;
            return (
              <div
                key={room}
                onClick={() => onSelectRoom(room)}
                onMouseEnter={() => setHoveredRow(key)}
                onMouseLeave={() => setHoveredRow(null)}
                style={{
                  display: 'flex', alignItems: 'center', padding: '7px 10px',
                  borderRadius: 8, cursor: 'pointer', marginBottom: 1,
                  background: active ? 'rgba(255,255,255,0.13)' : hov ? 'rgba(255,255,255,0.06)' : 'transparent',
                  transition: 'background 0.12s',
                }}
              >
                <span style={{ fontSize: 15, color: active ? '#fff' : '#5a6980', marginRight: 8, fontWeight: 300 }}>#</span>
                <span style={{ flex: 1, fontSize: 14, color: active ? '#fff' : count > 0 ? '#dde3ec' : '#8899aa', fontWeight: count > 0 ? 600 : 400 }}>
                  {room}
                </span>
                {count > 0 && <Badge count={count} />}
              </div>
            );
          })}
        </div>

        <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', margin: '4px 0 10px' }} />

        {/* ── USERS ── */}
        <div style={{ padding: '0 10px' }}>
          <div style={{ padding: '4px 6px 8px' }}>
            <span style={label}>Online — {users.length}</span>
          </div>

          {users.map((u, i) => {
            const key    = `dm:${u.username}`;
            const active = activeChat === key;
            const isMe   = u.username === username;
            const count  = !isMe ? (unread[key] ?? 0) : 0;
            const hov    = hoveredRow === key;
            return (
              <div
                key={i}
                onClick={() => !isMe && onSelectUser(u.username)}
                onMouseEnter={() => setHoveredRow(key)}
                onMouseLeave={() => setHoveredRow(null)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '6px 8px',
                  borderRadius: 8, marginBottom: 1, cursor: isMe ? 'default' : 'pointer',
                  background: active ? 'rgba(255,255,255,0.13)' : (!isMe && hov) ? 'rgba(255,255,255,0.06)' : 'transparent',
                  transition: 'background 0.12s',
                }}
              >
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <Avatar name={u.username} color={u.color} size={30} />
                  <span style={{
                    position: 'absolute', bottom: -1, right: -1,
                    width: 10, height: 10, background: '#3eba78',
                    border: '2px solid #1a2332', borderRadius: '50%',
                  }} />
                </div>
                <span style={{ flex: 1, fontSize: 13, color: active ? '#fff' : isMe ? '#7a8fa8' : '#c0cad8', fontWeight: count > 0 ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {u.username}{isMe ? ' (siz)' : ''}
                </span>
                {count > 0 && <Badge count={count} />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom: current user + logout */}
      <div style={{ padding: '10px 14px', borderTop: '1px solid rgba(255,255,255,0.06)', background: '#141d28', display: 'flex', alignItems: 'center', gap: 10 }}>
        {users.find(u => u.username === username) && (
          <>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <Avatar name={username} color={users.find(u => u.username === username)?.color ?? '#555'} size={32} />
              <span style={{ position: 'absolute', bottom: -1, right: -1, width: 10, height: 10, background: '#3eba78', border: '2px solid #141d28', borderRadius: '50%' }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{username}</div>
              <div style={{ fontSize: 11, color: '#3eba78' }}>● Online</div>
            </div>
            <button
              onClick={onLogout}
              title="Chiqish"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#5a6980', padding: '4px 6px', borderRadius: 6, fontSize: 16, lineHeight: 1, transition: 'color 0.15s', flexShrink: 0 }}
              onMouseEnter={e => e.currentTarget.style.color = '#e74c3c'}
              onMouseLeave={e => e.currentTarget.style.color = '#5a6980'}
            >
              ⏻
            </button>
          </>
        )}
      </div>
    </div>
  );
}

const label = {
  fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
  letterSpacing: '0.8px', color: '#4d6070',
};
