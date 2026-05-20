import { useState, useEffect } from 'react';
import socket from '../socket';
import './RoomScreen.css';

export default function RoomScreen({ onRoomReady, onBack }) {
  const [playerName, setPlayerName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (!socket.connected) socket.connect();

    socket.on('room-created', ({ code, playerId }) => {
      setConnecting(false);
      onRoomReady({ code, playerId, isHost: true });
    });

    socket.on('room-joined', ({ code, playerId, players }) => {
      setConnecting(false);
      onRoomReady({ code, playerId, isHost: false, players });
    });

    socket.on('join-error', msg => {
      setError(msg);
      setConnecting(false);
    });

    return () => {
      socket.off('room-created');
      socket.off('room-joined');
      socket.off('join-error');
    };
  }, [onRoomReady]);

  function handleCreate() {
    if (!playerName.trim()) return setError('이름을 입력해주세요');
    setError('');
    setConnecting(true);
    socket.emit('create-room', { playerName: playerName.trim() });
  }

  function handleJoin() {
    if (!playerName.trim()) return setError('이름을 입력해주세요');
    if (!joinCode.trim()) return setError('방 코드를 입력해주세요');
    setError('');
    setConnecting(true);
    socket.emit('join-room', { code: joinCode.trim().toUpperCase(), playerName: playerName.trim() });
  }

  return (
    <div className="room-screen">
      <button className="room-screen__back" onPointerDown={onBack}>← 뒤로</button>

      <div className="room-screen__hero">
        <div className="room-screen__bell">🔔</div>
        <h1 className="room-screen__title">온라인 대전</h1>
      </div>

      <div className="room-screen__section">
        <label className="room-screen__label">내 이름</label>
        <input
          className="room-screen__input"
          value={playerName}
          onChange={e => setPlayerName(e.target.value)}
          placeholder="이름을 입력하세요"
          maxLength={12}
          autoFocus
        />
      </div>

      {error && <div className="room-screen__error">{error}</div>}

      <button
        className="room-screen__btn room-screen__btn--primary"
        onPointerDown={handleCreate}
        disabled={connecting}
      >
        {connecting ? '연결 중…' : '방 만들기 🏠'}
      </button>

      <div className="room-screen__divider"><span>또는</span></div>

      <div className="room-screen__section">
        <label className="room-screen__label">방 코드로 참가</label>
        <div className="room-screen__join-row">
          <input
            className="room-screen__input room-screen__input--code"
            value={joinCode}
            onChange={e => setJoinCode(e.target.value.toUpperCase())}
            placeholder="XXXXXX"
            maxLength={6}
          />
          <button
            className="room-screen__btn room-screen__btn--join"
            onPointerDown={handleJoin}
            disabled={connecting}
          >
            참가
          </button>
        </div>
      </div>
    </div>
  );
}
