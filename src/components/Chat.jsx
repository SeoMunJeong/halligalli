import { useState, useEffect, useRef, useCallback } from 'react';
import socket from '../socket';
import './Chat.css';

// Player colors for name tags
const PLAYER_COLORS = ['#f6e05e', '#06d6a0', '#ff6b9d', '#74b9ff'];

export default function Chat({ roomCode, myPlayerId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const isOpenRef = useRef(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Keep ref in sync to avoid stale closures
  useEffect(() => { isOpenRef.current = isOpen; }, [isOpen]);

  useEffect(() => {
    function onMessage(msg) {
      setMessages(prev => {
        const next = [...prev, msg];
        return next.length > 200 ? next.slice(-200) : next;
      });
      if (!isOpenRef.current) setUnread(n => n + 1);
    }
    socket.on('chat-message', onMessage);
    return () => socket.off('chat-message', onMessage);
  }, []);

  // Scroll to bottom when new messages arrive while panel is open
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  function openChat() {
    setIsOpen(true);
    setUnread(0);
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'instant' });
      inputRef.current?.focus();
    }, 50);
  }

  function closeChat() {
    setIsOpen(false);
    inputRef.current?.blur();
  }

  const sendMessage = useCallback(() => {
    const text = input.trim();
    if (!text) return;
    socket.emit('chat-message', { code: roomCode, text });
    setInput('');
    inputRef.current?.focus();
  }, [input, roomCode]);

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      sendMessage();
    }
  }

  function formatTime(ts) {
    return new Date(ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <>
      {/* Floating button */}
      <button
        className={`chat-fab ${unread > 0 ? 'chat-fab--unread' : ''}`}
        onPointerDown={openChat}
        aria-label="채팅 열기"
      >
        💬
        {unread > 0 && (
          <span className="chat-fab__badge">{unread > 9 ? '9+' : unread}</span>
        )}
      </button>

      {/* Backdrop */}
      {isOpen && (
        <div className="chat-backdrop" onPointerDown={closeChat} />
      )}

      {/* Panel */}
      <div className={`chat-panel ${isOpen ? 'chat-panel--open' : ''}`}>
        <div className="chat-panel__handle" onPointerDown={closeChat} />

        <div className="chat-panel__header">
          <span className="chat-panel__title">💬 채팅</span>
          <button className="chat-panel__close" onPointerDown={closeChat}>✕</button>
        </div>

        <div className="chat-panel__messages">
          {messages.length === 0 && (
            <div className="chat-panel__empty">아직 메시지가 없습니다</div>
          )}
          {messages.map((msg, i) => {
            const isMe = msg.playerId === myPlayerId;
            const color = PLAYER_COLORS[msg.playerId % PLAYER_COLORS.length];
            const showName = !isMe && (i === 0 || messages[i - 1].playerId !== msg.playerId);
            return (
              <div key={i} className={`chat-msg ${isMe ? 'chat-msg--mine' : 'chat-msg--other'}`}>
                {showName && (
                  <div className="chat-msg__name" style={{ color }}>{msg.playerName}</div>
                )}
                <div className="chat-msg__row">
                  <div
                    className="chat-msg__bubble"
                    style={isMe ? {} : { borderLeftColor: color }}
                  >
                    {msg.text}
                  </div>
                  <div className="chat-msg__time">{formatTime(msg.timestamp)}</div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-panel__input-row">
          <input
            ref={inputRef}
            className="chat-panel__input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="메시지 입력…"
            maxLength={120}
          />
          <button
            className="chat-panel__send"
            onPointerDown={sendMessage}
            disabled={!input.trim()}
          >
            ➤
          </button>
        </div>
      </div>
    </>
  );
}
