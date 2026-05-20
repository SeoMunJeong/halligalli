import { FRUITS, FRUIT_EMOJI, FRUIT_NAME, FRUIT_COLOR } from '../utils/deck';
import './FruitCounter.css';

export default function FruitCounter({ fruitCounts, totalPlayers }) {
  if (!fruitCounts) return null;

  return (
    <div className="fruit-counter">
      {FRUITS.map(fruit => {
        const count = fruitCounts[fruit] || 0;
        const threshold = totalPlayers >= 3 ? 5 : 5;
        const isWinning = count > 0 && count % threshold === 0;
        return (
          <div
            key={fruit}
            className={`fruit-counter__item ${isWinning ? 'fruit-counter__item--win' : ''}`}
            style={{ '--fc': FRUIT_COLOR[fruit] }}
          >
            <span className="fruit-counter__emoji">{FRUIT_EMOJI[fruit]}</span>
            <span className="fruit-counter__count">{count}</span>
          </div>
        );
      })}
    </div>
  );
}
