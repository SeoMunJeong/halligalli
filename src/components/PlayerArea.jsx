import CardDisplay from './CardDisplay';
import './PlayerArea.css';

export default function PlayerArea({
  player,
  isCurrentTurn,
  isBottom,
  onFlip,
  isHuman,
  flipAnimKey,
  showFlipHint,
  compact = false,
}) {
  const topCard = player.tableCards.length > 0
    ? player.tableCards[player.tableCards.length - 1]
    : null;
  const deckCount = player.deck.length;
  const tableCount = player.tableCards.length;
  const totalCards = deckCount + tableCount;

  return (
    <div
      className={[
        'player-area',
        isBottom ? 'player-area--bottom' : 'player-area--top',
        isCurrentTurn ? 'player-area--active' : '',
        player.eliminated ? 'player-area--eliminated' : '',
        compact ? 'player-area--compact' : '',
      ].join(' ')}
    >
      <div className="player-area__header">
        <span className="player-area__icon">{player.isAI ? '🤖' : '👤'}</span>
        <span className="player-area__name">{player.name}</span>
        {player.eliminated ? (
          <span className="player-area__badge player-area__badge--out">탈락</span>
        ) : (
          <span className="player-area__badge">🃏 {totalCards}</span>
        )}
      </div>

      <div className="player-area__cards">
        {/* Deck pile */}
        <div className="player-area__pile">
          {deckCount > 0 ? (
            <>
              <CardDisplay faceDown size={compact ? 'sm' : 'md'} />
              {deckCount > 1 && (
                <div className="player-area__pile-shadow" />
              )}
            </>
          ) : (
            <div className="player-area__pile-empty">빈 덱</div>
          )}
        </div>

        {/* Arrow */}
        <div className="player-area__arrow">→</div>

        {/* Flipped card on table */}
        <div className="player-area__table">
          {topCard ? (
            <CardDisplay card={topCard} size={compact ? 'sm' : 'md'} animKey={flipAnimKey} />
          ) : (
            <div className="player-area__table-empty">
              <span>여기에<br />쌓입니다</span>
            </div>
          )}
          {tableCount > 1 && (
            <div className="player-area__table-count">×{tableCount}</div>
          )}
        </div>
      </div>

      {isCurrentTurn && isHuman && !player.eliminated && (
        <button
          className={`flip-btn ${showFlipHint ? 'flip-btn--pulse' : ''}`}
          onPointerDown={onFlip}
        >
          카드 뒤집기 ▶
        </button>
      )}

      {isCurrentTurn && player.isAI && (
        <div className="player-area__ai-thinking">생각 중…</div>
      )}
    </div>
  );
}
