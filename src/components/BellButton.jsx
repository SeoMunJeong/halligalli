import { useState } from 'react';
import { playBell } from '../utils/sound';
import './BellButton.css';

export default function BellButton({ onRing, disabled }) {
  const [ringing, setRinging] = useState(false);

  function handleRing() {
    if (disabled || ringing) return;
    setRinging(true);
    playBell();
    onRing();
    setTimeout(() => setRinging(false), 600);
  }

  return (
    <button
      className={`bell-btn ${ringing ? 'bell-btn--ringing' : ''} ${disabled ? 'bell-btn--disabled' : ''}`}
      onPointerDown={handleRing}
      aria-label="종 치기"
    >
      <span className="bell-btn__icon">🔔</span>
      <span className="bell-btn__label">종!</span>
    </button>
  );
}
