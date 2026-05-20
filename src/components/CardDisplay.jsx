import { FRUIT_EMOJI, FRUIT_COLOR } from '../utils/deck';
import './CardDisplay.css';

const POSITIONS = {
  1: [[50, 50]],
  2: [[30, 50], [70, 50]],
  3: [[25, 35], [75, 35], [50, 70]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
};

export default function CardDisplay({ card, faceDown = false, size = 'md', animKey }) {
  if (faceDown || !card) {
    return (
      <div className={`card card--back card--${size}`}>
        <span className="card__back-pattern">🃏</span>
      </div>
    );
  }

  const emoji = FRUIT_EMOJI[card.fruit];
  const color = FRUIT_COLOR[card.fruit];
  const positions = POSITIONS[card.count] || POSITIONS[1];
  const fontSize = size === 'lg' ? '2.2rem' : size === 'sm' ? '1rem' : '1.6rem';

  return (
    <div
      className={`card card--face card--${size}`}
      style={{ '--fruit-color': color }}
      key={animKey}
    >
      <div className="card__fruits" style={{ fontSize }}>
        {positions.map(([x, y], i) => (
          <span
            key={i}
            className="card__fruit"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            {emoji}
          </span>
        ))}
      </div>
      <div className="card__count" style={{ color }}>
        {card.count}
      </div>
    </div>
  );
}
