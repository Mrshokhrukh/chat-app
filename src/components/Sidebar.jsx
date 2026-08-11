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

const STATUS_COLORS = { online: '#3eba78', away: '#f39c12', busy: '#e74c3c' };
const STATUS_LABELS = { online: 'Online', away: 'Away', busy: 'Busy' };

export default function Sidebar({
  rooms, users, activeChat, unread, username, darkMode, onToggleDark,
  onSelectRoom, onSelectUser, onCreateRoom, onLogout, onSetStatus, currentStatus,
  className = '',
}) {
  const [showInput, setShowInput]   = useState(false);
  const [newRoom, setNewRoom]       = useState('');
  const [hoveredRow, setHoveredRow] = useState(null);
  const [showStatus, setShowStatus] = useState(false);
  const inputRef = useRef(null);

  const openInput = () => {
    setShowInput(true);
    setTimeout(() => inputRef.current?.focus(), 40);
  };

  const submitRoom = (e) => {
    e.preventDefault();
    if (newRoom.trim()) { onCreateRoom(newRoom.trim()); setNewRoom(''); setShowInput(false); }
  };

  const myUser = users.find(u => u.username === username);

  return (
    <div className={`app-sidebar${className ? ' ' + className : ''}`} style={{ width: 260, background: '#1a2332', color: '#c8d1da', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>

      {/* Brand */}
      <div style={{ padding: '18px 20px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16, color: '#fff', letterSpacing: '-0.4px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 20 }}>💬</span>
            ChatApp
          </div>
          <div style={{ fontSize: 12, color: '#5a6980', marginTop: 2 }}>Real-time messaging</div>
        </div>
        {/* Dark mode toggle */}
        <button
          onClick={onToggleDark}
          title={darkMode ? 'Yorug\' rejim' : 'Qorong\'u rejim'}
          style={{ background: 'rgba(255,255,255,0.07)', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', fontSize: 16, color: '#9bb0cc', transition: 'background 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.14)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>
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
                onBlur={() => { if (!newRoom.trim()) setShowInput(false); }}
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
            const stColor = STATUS_COLORS[u.status ?? 'online'];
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
                    width: 10, height: 10, background: stColor,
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

      {/* Bottom: user info + status + logout */}
      <div style={{ padding: '10px 14px', borderTop: '1px solid rgba(255,255,255,0.06)', background: '#141d28', position: 'relative' }}>
        {showStatus && (
          <div style={{
            position: 'absolute', bottom: '100%', left: 14, right: 14, marginBottom: 6,
            background: '#1a2332', border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 10, overflow: 'hidden', boxShadow: '0 -4px 16px rgba(0,0,0,0.3)',
          }}>
            {Object.entries(STATUS_LABELS).map(([key, lbl]) => (
              <button
                key={key}
                onClick={() => { onSetStatus(key); setShowStatus(false); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                  padding: '9px 14px', background: currentStatus === key ? 'rgba(255,255,255,0.08)' : 'none',
                  border: 'none', cursor: 'pointer', color: '#c8d1da', fontSize: 13, textAlign: 'left',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                onMouseLeave={e => e.currentTarget.style.background = currentStatus === key ? 'rgba(255,255,255,0.08)' : 'none'}
              >
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLORS[key], display: 'inline-block', flexShrink: 0 }} />
                {lbl}
              </button>
            ))}
          </div>
        )}

        {myUser && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{ position: 'relative', flexShrink: 0, cursor: 'pointer' }}
              onClick={() => setShowStatus(s => !s)}
              title="Status o'zgartirish"
            >
              <Avatar name={username} color={myUser.color ?? '#555'} size={32} />
              <span style={{ position: 'absolute', bottom: -1, right: -1, width: 10, height: 10, background: STATUS_COLORS[currentStatus ?? 'online'], border: '2px solid #141d28', borderRadius: '50%' }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{username}</div>
              <div
                style={{ fontSize: 11, color: STATUS_COLORS[currentStatus ?? 'online'], cursor: 'pointer' }}
                onClick={() => setShowStatus(s => !s)}
              >
                ● {STATUS_LABELS[currentStatus ?? 'online']}
              </div>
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
          </div>
        )}
      </div>
    </div>
  );
}

const label = {
  fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
  letterSpacing: '0.8px', color: '#4d6070',
};
