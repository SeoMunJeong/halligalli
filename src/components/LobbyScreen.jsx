import { useState, useEffect } from 'react';
import socket from '../socket';
import Chat from './Chat';
import './LobbyScreen.css';

const DIFFICULTY_LABELS = { easy: '쉬움', medium: '보통', hard: '어려움' };

export default function LobbyScreen({ roomInfo, onGameStart, onBack }) {
  const { code, playerId, isHost } = roomInfo;
  const [players, setPlayers] = useState(roomInfo.players || []);
  const [aiDifficulty, setAiDifficulty] = useState('medium');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    socket.on('room-updated', ({ players: p }) => setPlayers(p));
    socket.on('room-closed', msg => { alert(msg || '방이 닫혔습니다'); onBack(); });
    socket.on('kicked', () => { alert('방에서 퇴장되었습니다'); onBack(); });
    socket.on('game-state', ({ gameState }) => onGameStart(gameState));
    socket.on('join-error', msg => setError(msg));

    return () => {
      socket.off('room-updated');
      socket.off('room-closed');
      socket.off('kicked');
      socket.off('game-state');
      socket.off('join-error');
    };
  }, [onBack, onGameStart]);

  function handleCopyCode() {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleAddAI() {
    socket.emit('add-ai', { code, difficulty: aiDifficulty });
  }

  function handleRemove(pid) {
    socket.emit('remove-player', { code, playerId: pid });
  }

  function handleStart() {
    if (players.length < 2) return setError('최소 2명이 필요합니다');
    socket.emit('start-game', { code });
  }

  return (
    <>
    <div className="lobby">
      <button className="lobby__back" onPointerDown={onBack}>← 나가기</button>

      <div className="lobby__code-section">
        <div className="lobby__code-label">방 코드</div>
        <button className="lobby__code" onPointerDown={handleCopyCode}>
          {code}
          <span className="lobby__copy-hint">{copied ? '복사됨!' : '탭하여 복사'}</span>
        </button>
        <div className="lobby__code-desc">이 코드를 친구에게 알려주세요</div>
      </div>

      <div className="lobby__players">
        <div className="lobby__section-title">참가자 ({players.length}/4)</div>
        {players.map(p => (
          <div key={p.id} className={`lobby__player ${p.id === playerId ? 'lobby__player--me' : ''}`}>
            <span className="lobby__player-icon">{p.isAI ? '🤖' : '👤'}</span>
            <span className="lobby__player-name">{p.name}</span>
            {p.id === playerId && <span className="lobby__player-tag">나</span>}
            {!isHost && p.id === 0 && <span className="lobby__player-tag lobby__player-tag--host">방장</span>}
            {isHost && p.id !== 0 && (
              <button className="lobby__remove" onPointerDown={() => handleRemove(p.id)}>✕</button>
            )}
          </div>
        ))}
      </div>

      {isHost && players.length < 4 && (
        <div className="lobby__ai-section">
          <div className="lobby__section-title">AI 추가</div>
          <div className="lobby__ai-row">
            <div className="lobby__diff-btns">
              {['easy', 'medium', 'hard'].map(d => (
                <button
                  key={d}
                  className={`lobby__diff-btn ${aiDifficulty === d ? 'lobby__diff-btn--active' : ''}`}
                  onPointerDown={() => setAiDifficulty(d)}
                >
                  {DIFFICULTY_LABELS[d]}
                </button>
              ))}
            </div>
            <button className="lobby__add-ai-btn" onPointerDown={handleAddAI}>
              🤖 추가
            </button>
          </div>
        </div>
      )}

      {error && <div className="lobby__error">{error}</div>}

      {isHost ? (
        <button
          className="lobby__start-btn"
          onPointerDown={handleStart}
          disabled={players.length < 2}
        >
          게임 시작! 🔔
        </button>
      ) : (
        <div className="lobby__waiting">
          <div className="lobby__waiting-dots">
            <span /><span /><span />
          </div>
          방장이 게임을 시작할 때까지 기다려주세요
        </div>
      )}
    </div>
    <Chat roomCode={code} myPlayerId={playerId} />
    </>
  );
}
