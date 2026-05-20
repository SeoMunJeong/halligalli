import { useEffect } from 'react';
import { FRUIT_EMOJI, FRUIT_NAME } from '../utils/deck';
import { playBell, playWrong } from '../utils/sound';
import './ResultOverlay.css';

export default function ResultOverlay({ bellResult, players, onContinue }) {
  if (!bellResult) return null;

  useEffect(() => {
    if (bellResult.isCorrect) playBell();
    else playWrong();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ringer = players[bellResult.ringerId];

  return (
    <div className="overlay" onPointerDown={onContinue}>
      <div className={`overlay__card ${bellResult.isCorrect ? 'overlay__card--correct' : 'overlay__card--wrong'}`}>
        <div className="overlay__icon">
          {bellResult.isCorrect ? '🎉' : '💸'}
        </div>
        <div className="overlay__title">
          {bellResult.isCorrect ? '정답!' : '오답!'}
        </div>
        <div className="overlay__ringer">{ringer.name}</div>
        <div className="overlay__message">{bellResult.message}</div>

        {bellResult.isCorrect && bellResult.winningFruits.length > 0 && (
          <div className="overlay__fruits">
            {bellResult.winningFruits.map(f => (
              <span key={f} className="overlay__fruit">
                {FRUIT_EMOJI[f]} {FRUIT_NAME[f]}
              </span>
            ))}
          </div>
        )}

        <div className="overlay__hint">화면을 탭하여 계속</div>
      </div>
    </div>
  );
}
