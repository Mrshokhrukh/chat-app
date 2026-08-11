import { useCallback, useEffect, useRef, useState } from 'react';
import { socket } from './socket';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';

// ── Login ekrani ───────────────────────────────────────────────────
function JoinScreen({ onJoin, error, loading }) {
  const [username, setUsername] = useState('');
  const [phone, setPhone]       = useState('');
  const [focusedField, setFocus] = useState(null);

  const submit = (e) => {
    e.preventDefault();
    if (username.trim() && phone.trim()) onJoin({ username: username.trim(), phone: phone.trim() });
  };

  const inputStyle = (field) => ({
    width: '100%', padding: '12px 14px', fontSize: 14, outline: 'none',
    border: `2px solid ${focusedField === field ? '#0084ff' : '#e8e8e8'}`,
    borderRadius: 10, background: '#fafafa', boxSizing: 'border-box',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    boxShadow: focusedField === field ? '0 0 0 4px rgba(0,132,255,0.1)' : 'none',
  });

  return (
    <div style={{
      height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #1a2332 0%, #2c3e55 100%)',
    }}>
      <form onSubmit={submit} style={{
        background: '#fff', padding: '44px 40px', borderRadius: 20,
        boxShadow: '0 24px 64px rgba(0,0,0,0.3)', display: 'flex',
        flexDirection: 'column', gap: 16, width: '100%', maxWidth: 380, margin: '0 16px',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <div style={{ fontSize: 48, marginBottom: 10 }}>💬</div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#111' }}>ChatApp</h2>
          <p style={{ margin: '6px 0 0', color: '#999', fontSize: 13 }}>
            Kiring yoki ro'yxatdan o'ting
          </p>
        </div>

        {error && (
          <div style={{ background: '#fff1f0', border: '1px solid #ffa39e', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#cf1322' }}>
            ⚠️ {error}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>Ism</label>
          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            onFocus={() => setFocus('username')}
            onBlur={() => setFocus(null)}
            placeholder="Ismingiz..."
            autoFocus
            style={inputStyle('username')}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>Telefon raqam</label>
          <input
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            onFocus={() => setFocus('phone')}
            onBlur={() => setFocus(null)}
            placeholder="+998 90 123 45 67"
            style={inputStyle('phone')}
          />
        </div>

        <button
          type="submit"
          disabled={loading || !username.trim() || !phone.trim()}
          style={{
            padding: '13px', marginTop: 4,
            background: username.trim() && phone.trim() && !loading ? '#0084ff' : '#c8d8ee',
            color: '#fff', border: 'none', borderRadius: 10, fontSize: 15,
            fontWeight: 700, cursor: username.trim() && phone.trim() && !loading ? 'pointer' : 'default',
            transition: 'background 0.2s',
          }}
        >
          {loading ? 'Ulanmoqda...' : 'Kirish →'}
        </button>

        <p style={{ margin: 0, fontSize: 12, color: '#bbb', textAlign: 'center' }}>
          Yangi foydalanuvchi bo'lsangiz avtomatik ro'yxatdan o'tiladi
        </p>
      </form>
    </div>
  );
}

// ── Loading ekrani ─────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #1a2332 0%, #2c3e55 100%)', gap: 16 }}>
      <div style={{ fontSize: 48 }}>💬</div>
      <div style={{ color: '#fff', fontSize: 16, fontWeight: 600 }}>ChatApp</div>
      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        {[0, 1, 2].map(i => (
          <span key={i} className="typing-dot" style={{ background: 'rgba(255,255,255,0.6)' }} />
        ))}
      </div>
    </div>
  );
}

// ── Asosiy App ─────────────────────────────────────────────────────
export default function App() {
  const [joined, setJoined]         = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [authError, setAuthError]   = useState('');
  const [username, setUsername]     = useState('');
  const [users, setUsers]           = useState([]);
  const [rooms, setRooms]           = useState(['general', 'random']);
  const [messages, setMessages]     = useState({});
  const [unread, setUnread]         = useState({});
  const [activeChat, setActiveChat] = useState('room:general');
  const [typingMap, setTypingMap]   = useState({});
  const [darkMode, setDarkMode]     = useState(() => localStorage.getItem('chat_dark') === '1');
  const [status, setStatus]         = useState('online');
  const [sidebarOpen, setSidebar]   = useState(false);
  const [scrollToMsgId, setScrollMsg] = useState(null);

  const activeChatRef = useRef('room:general');
  const usernameRef   = useRef('');

  // Apply dark mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('chat_dark', darkMode ? '1' : '0');
  }, [darkMode]);

  const addMsg = useCallback((key, msg) => {
    setMessages(prev => ({ ...prev, [key]: [...(prev[key] ?? []), msg] }));
    if (activeChatRef.current !== key) {
      setUnread(prev => ({ ...prev, [key]: (prev[key] ?? 0) + 1 }));
      // Browser notification
      if (document.hidden && Notification.permission === 'granted') {
        const sender = msg.username ?? msg.from ?? 'Yangi xabar';
        new Notification(sender, { body: msg.text, icon: '/favicon.ico' });
      }
    }
  }, []);

  // Request notification permission on join
  const requestNotif = () => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('chat_token');
    if (token) {
      setConnecting(true);
      socket.auth = { token };
      socket.connect();
    }

    socket.on('new_token', (tok) => localStorage.setItem('chat_token', tok));

    socket.on('connect_error', (err) => {
      setConnecting(false);
      if (['AUTH_EXPIRED', 'AUTH_REQUIRED', 'AUTH_FAILED'].includes(err.message)) {
        localStorage.removeItem('chat_token');
        setJoined(false);
        setAuthError(err.message === 'AUTH_EXPIRED' ? 'Sessiya tugadi, qayta kiring' : 'Ulanishda xato yuz berdi');
        socket.disconnect();
      }
    });

    socket.on('init', ({ username: u, myColor, rooms: r, history, users: ul }) => {
      setConnecting(false);
      setAuthError('');
      usernameRef.current = u;
      setUsername(u);
      setRooms(r);
      setMessages({ 'room:general': history });
      setUsers(ul);
      setJoined(true);
      requestNotif();
    });

    socket.on('users', setUsers);
    socket.on('message', (msg) => addMsg(`room:${msg.room}`, msg));

    socket.on('room_history', ({ room, messages: msgs }) =>
      setMessages(prev => ({ ...prev, [`room:${room}`]: msgs }))
    );

    socket.on('room_created', (id) =>
      setRooms(prev => [...new Set([...prev, id])])
    );

    socket.on('room_created_ack', (id) => switchChat(`room:${id}`));

    socket.on('private_message', (msg) => {
      const me      = usernameRef.current;
      const partner = msg.from === me ? msg.to : msg.from;
      addMsg(`dm:${partner}`, msg);
    });

    socket.on('dm_history', ({ with: w, messages: msgs }) =>
      setMessages(prev => ({ ...prev, [`dm:${w}`]: msgs }))
    );

    socket.on('typing', ({ room, users: t }) =>
      setTypingMap(prev => ({ ...prev, [`room:${room}`]: t }))
    );

    socket.on('dm_typing', ({ from }) =>
      setTypingMap(prev => ({ ...prev, [`dm:${from}`]: [from] }))
    );

    socket.on('dm_stopped_typing', ({ from }) =>
      setTypingMap(prev => ({ ...prev, [`dm:${from}`]: [] }))
    );

    socket.on('reaction_update', ({ msgId, room, reactions }) => {
      const key = `room:${room}`;
      setMessages(prev => ({
        ...prev,
        [key]: (prev[key] ?? []).map(m => m.id === msgId ? { ...m, reactions } : m),
      }));
    });

    socket.on('message_updated', (msg) => {
      const key = `room:${msg.room}`;
      setMessages(prev => ({
        ...prev,
        [key]: (prev[key] ?? []).map(m => m.id === msg.id ? { ...m, text: msg.text, edited: true } : m),
      }));
    });

    socket.on('message_deleted', ({ msgId, room }) => {
      const key = `room:${room}`;
      setMessages(prev => ({
        ...prev,
        [key]: (prev[key] ?? []).map(m => m.id === msgId ? { ...m, deleted: true } : m),
      }));
    });

    return () => {
      ['new_token','connect_error','init','users','message','room_history','room_created',
       'room_created_ack','private_message','dm_history','typing','dm_typing',
       'dm_stopped_typing','reaction_update','message_updated','message_deleted',
      ].forEach(e => socket.off(e));
    };
  }, [addMsg]);

  const switchChat = (key) => {
    activeChatRef.current = key;
    setActiveChat(key);
    setUnread(prev => ({ ...prev, [key]: 0 }));
    setSidebar(false);
    if (key.startsWith('room:')) socket.emit('join_room', key.slice(5));
    else socket.emit('get_dm_history', key.slice(3));
  };

  const handleJoin = ({ username: u, phone }) => {
    setAuthError('');
    setConnecting(true);
    socket.auth = { username: u, phone };
    socket.connect();
  };

  const handleLogout = () => {
    localStorage.removeItem('chat_token');
    socket.disconnect();
    setJoined(false);
    setUsername('');
    setUsers([]);
    setMessages({});
    setUnread({});
    setRooms(['general', 'random']);
    setActiveChat('room:general');
    activeChatRef.current = 'room:general';
    usernameRef.current = '';
    setTypingMap({});
    setAuthError('');
  };

  const handleSend = (text, replyTo, attachment) => {
    if (activeChat.startsWith('room:')) {
      socket.emit('message', {
        room: activeChat.slice(5), text,
        replyTo: replyTo ?? null,
        attachment: attachment ?? null,
      });
    } else {
      socket.emit('private_message', { to: activeChat.slice(3), text });
    }
  };

  const handleReact = ({ msgId, emoji }) => {
    if (!activeChat.startsWith('room:')) return;
    socket.emit('react', { msgId, room: activeChat.slice(5), emoji });
  };

  const handleEdit = ({ msgId, room, text }) => {
    socket.emit('edit_message', { msgId, room, text });
  };

  const handleDelete = ({ msgId, room }) => {
    socket.emit('delete_message', { msgId, room });
  };

  const handleJumpToMsg = (room, msgId) => {
    switchChat(`room:${room}`);
    setScrollMsg(msgId ?? null);
  };

  const handleSetStatus = (s) => {
    setStatus(s);
    socket.emit('set_status', s);
  };

  const handleTypingStart = () => {
    if (activeChat.startsWith('room:')) socket.emit('typing_start', activeChat.slice(5));
    else socket.emit('dm_typing_start', activeChat.slice(3));
  };

  const handleTypingStop = () => {
    if (activeChat.startsWith('room:')) socket.emit('typing_stop', activeChat.slice(5));
    else socket.emit('dm_typing_stop', activeChat.slice(3));
  };

  if (connecting) return <LoadingScreen />;

  if (!joined) return (
    <JoinScreen onJoin={handleJoin} error={authError} loading={connecting} />
  );

  return (
    <div style={{ height: '100vh', display: 'flex', fontFamily: 'system-ui, -apple-system, sans-serif', overflow: 'hidden', position: 'relative' }}>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebar(false)}
          style={{ display: 'block' }}
        />
      )}

      <Sidebar
        rooms={rooms}
        users={users}
        activeChat={activeChat}
        unread={unread}
        username={username}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode(d => !d)}
        currentStatus={status}
        onSelectRoom={(id) => switchChat(`room:${id}`)}
        onSelectUser={(u) => { if (u !== username) switchChat(`dm:${u}`); }}
        onCreateRoom={(name) => socket.emit('create_room', name)}
        onLogout={handleLogout}
        onSetStatus={handleSetStatus}
        className={sidebarOpen ? 'open' : ''}
      />

      <ChatArea
        activeChat={activeChat}
        messages={messages[activeChat] ?? []}
        username={username}
        typing={typingMap[activeChat] ?? []}
        onSend={handleSend}
        onReact={handleReact}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onTypingStart={handleTypingStart}
        onTypingStop={handleTypingStop}
        onOpenSidebar={() => setSidebar(true)}
        onJumpToMsg={handleJumpToMsg}
        scrollToMsgId={scrollToMsgId}
        onClearScrollTarget={() => setScrollMsg(null)}
      />
    </div>
  );
}
