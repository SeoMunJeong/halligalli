import { useState, useEffect } from 'react';
import socket from '../socket';
import './ChatOverlay.css';

const PLAYER_COLORS = ['#f6e05e', '#06d6a0', '#ff6b9d', '#74b9ff'];

// Position on screen for each layout slot (0=bottom, 1=top, 2=left, 3=right)
const SLOT_POSITIONS = [
  { bottom: '26%', left: '50%',  transform: 'translateX(-50%)' },
  { top:    '26%', left: '50%',  transform: 'translateX(-50%)' },
  { top:    '50%', left:  '4%',  transform: 'translateY(-50%)' },
  { top:    '50%', right: '4%',  transform: 'translateY(-50%)' },
];

export default function ChatOverlay({ players, myPlayerId }) {
  // bubbles: [{ id, playerId, playerName, text }]
  const [bubbles, setBubbles] = useState([]);

  useEffect(() => {
    function onMsg(msg) {
      const id = Date.now() + Math.random();
      setBubbles(prev => [...prev, { id, ...msg }]);
      setTimeout(() => setBubbles(prev => prev.filter(b => b.id !== id)), 4200);
    }
    socket.on('chat-message', onMsg);
    return () => socket.off('chat-message', onMsg);
  }, []);

  if (!bubbles.length) return null;

  const n = players.length;

  return (
    <div className="chat-overlay">
      {bubbles.map(b => {
        // Which layout slot is this player in?
        const layoutIdx = ((b.playerId - myPlayerId) + n) % n;
        const pos = SLOT_POSITIONS[layoutIdx] || SLOT_POSITIONS[0];
        const color = PLAYER_COLORS[b.playerId % PLAYER_COLORS.length];

        return (
          <div
            key={b.id}
            className="chat-overlay__bubble"
            style={{ ...pos, '--pc': color }}
          >
            <span className="chat-overlay__name">{b.playerName}</span>
            <span className="chat-overlay__text">{b.text}</span>
          </div>
        );
      })}
    </div>
  );
}
