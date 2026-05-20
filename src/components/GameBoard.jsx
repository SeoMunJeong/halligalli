import { useEffect, useRef, useCallback } from 'react';
import { useGame } from '../hooks/useGame';
import { useOnlineGame } from '../hooks/useOnlineGame';
import socket from '../socket';
import PlayerArea from './PlayerArea';
import BellButton from './BellButton';
import FruitCounter from './FruitCounter';
import CardDisplay from './CardDisplay';
import ResultOverlay from './ResultOverlay';
import Chat from './Chat';
import ChatOverlay from './ChatOverlay';
import {
  isBellConditionMet,
  shouldAIRingBell,
  getAIBellDelay,
} from '../utils/gameLogic';
import { playCardFlip } from '../utils/sound';
import './GameBoard.css';

// Reorder players so myPlayerId is always at layout index 0 (bottom)
function getLayoutPlayers(players, myPlayerId) {
  const n = players.length;
  return Array.from({ length: n }, (_, i) => players[(myPlayerId + i) % n]);
}

function SidePlayer({ player, isCurrentTurn, flipAnimKey, onFlip, isOnline, expanded = false }) {
  const topCard = player.tableCards.at(-1);
  const total = player.deck.length + player.tableCards.length;
  const canFlip = isCurrentTurn && !player.isAI && !player.eliminated && onFlip;

  return (
    <div className={[
      'side-player',
      isCurrentTurn ? 'side-player--active' : '',
      player.eliminated ? 'side-player--eliminated' : '',
      expanded ? 'side-player--expanded' : '',
    ].join(' ')}>
      <div className="side-player__header">
        <span>{player.isAI ? '🤖' : '👤'}</span>
        <span className="side-player__name">{player.name}</span>
        <span className="side-player__count">🃏{total}</span>
      </div>

      {expanded ? (
        <div className="side-player__cards-row">
          <div className="side-player__pile">
            {player.deck.length > 0
              ? <CardDisplay faceDown size="sm" />
              : <div className="side-player__pile-empty">빈 덱</div>
            }
          </div>
          <span className="side-player__arrow">→</span>
          <div className="side-player__table-slot">
            {topCard
              ? <CardDisplay card={topCard} size="sm" animKey={flipAnimKey} />
              : <div className="side-player__table-empty">여기에<br />쌓임</div>
            }
          </div>
        </div>
      ) : (
        <div className="side-player__card-wrap">
          {topCard
            ? <CardDisplay card={topCard} size="sm" animKey={flipAnimKey} />
            : <div className="side-player__empty">—</div>
          }
        </div>
      )}

      {canFlip && (
        <button className="side-player__flip" onPointerDown={onFlip}>▶ 뒤집기</button>
      )}
      {isCurrentTurn && player.isAI && (
        <div className="side-player__thinking">생각 중…</div>
      )}
    </div>
  );
}

function GameOverScreen({ state, myPlayerId, isOnline, roomCode, onHome }) {
  const winner = state.players[state.winner];
  return (
    <>
      <div className="gameover">
        <div className="gameover__content">
          <div className="gameover__trophy">🏆</div>
          <h2 className="gameover__name">{winner?.name}</h2>
          <p className="gameover__msg">승리!</p>
          <div className="gameover__scores">
            {state.players.map(p => (
              <div key={p.id} className={`gameover__score ${p.id === state.winner ? 'gameover__score--winner' : ''}`}>
                <span>{p.isAI ? '🤖' : '👤'} {p.name}{p.id === myPlayerId ? ' (나)' : ''}</span>
                <span>🃏 {p.deck.length + p.tableCards.length}</span>
              </div>
            ))}
          </div>
          <button className="gameover__btn" onPointerDown={onHome}>
            {isOnline ? '로비로' : '다시 하기'}
          </button>
        </div>
      </div>
      {isOnline && <Chat roomCode={roomCode} myPlayerId={myPlayerId} />}
    </>
  );
}

// ──────────────────────────────────────────────
// Local mode: manages AI, uses useGame hook
// ──────────────────────────────────────────────
function LocalGameBoard({ config, onHome }) {
  const { state, fruitCounts, bellActive, startGame, flipCard, ringBell, continueGame } = useGame();
  const aiTimers = useRef([]);

  useEffect(() => {
    startGame(config);
    return () => aiTimers.current.forEach(t => clearTimeout(t));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // AI flip
  useEffect(() => {
    if (state.phase !== 'playing') return;
    const player = state.players[state.currentPlayerIndex];
    if (!player?.isAI || player.eliminated) return;
    const delay = 600 + Math.random() * 800;
    const t = setTimeout(() => flipCard(), delay);
    aiTimers.current.push(t);
    return () => clearTimeout(t);
  }, [state.phase, state.currentPlayerIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // AI bell
  useEffect(() => {
    if (state.phase !== 'playing' || !bellActive || !state.lastFlippedCard) return;
    const correct = isBellConditionMet(state.players, state.totalPlayers);
    const timers = [];
    state.players.forEach(p => {
      if (!p.isAI || p.eliminated) return;
      if (!shouldAIRingBell(p.aiDifficulty, correct)) return;
      const t = setTimeout(() => ringBell(p.id), getAIBellDelay(p.aiDifficulty));
      timers.push(t);
      aiTimers.current.push(t);
    });
    return () => timers.forEach(t => clearTimeout(t));
  }, [state.flipAnimKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-continue after AI bell result
  useEffect(() => {
    if (state.phase !== 'bell_result') return;
    const ringer = state.players[state.bellResult?.ringerId];
    if (!ringer?.isAI) return;
    const t = setTimeout(() => continueGame(), 2000);
    aiTimers.current.push(t);
    return () => clearTimeout(t);
  }, [state.phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const humanRingBell = useCallback(() => {
    const p = state.players.find(pl => !pl.isAI && !pl.eliminated);
    if (p) ringBell(p.id);
  }, [state.players, ringBell]);

  if (state.phase === 'idle') return null;
  if (state.phase === 'game_over') {
    return <GameOverScreen state={state} myPlayerId={0} isOnline={false} onHome={onHome} />;
  }

  return (
    <BoardView
      state={state}
      fruitCounts={fruitCounts}
      bellActive={bellActive}
      myPlayerId={0}
      isOnline={false}
      onFlip={flipCard}
      onRing={humanRingBell}
      onContinue={() => {
        const ringer = state.players[state.bellResult?.ringerId];
        if (!ringer?.isAI) continueGame();
      }}
      onHome={onHome}
    />
  );
}

// ──────────────────────────────────────────────
// Online mode: server drives game, uses socket
// ──────────────────────────────────────────────
function OnlineGameBoard({ roomCode, myPlayerId, initialGameState, onHome }) {
  const { state, fruitCounts, bellActive, flipCard, ringBell, continueGame } = useOnlineGame(roomCode);
  const gameState = state || initialGameState;

  useEffect(() => {
    return () => {
      socket.off('game-state');
    };
  }, []);

  if (!gameState) return <div className="board-loading">게임 로딩 중…</div>;
  if (gameState.phase === 'game_over') {
    return <GameOverScreen state={gameState} myPlayerId={myPlayerId} isOnline roomCode={roomCode} onHome={onHome} />;
  }

  const isMyTurn = gameState.currentPlayerIndex === myPlayerId;

  const handleFlip = () => {
    if (isMyTurn) flipCard();
  };

  const handleRing = () => {
    ringBell();
  };

  const handleContinue = () => {
    const ringer = gameState.players[gameState.bellResult?.ringerId];
    if (!ringer?.isAI) continueGame();
  };

  return (
    <>
      <BoardView
        state={gameState}
        fruitCounts={fruitCounts}
        bellActive={bellActive}
        myPlayerId={myPlayerId}
        isOnline
        onFlip={handleFlip}
        onRing={handleRing}
        onContinue={handleContinue}
        onHome={onHome}
      />
      <Chat roomCode={roomCode} myPlayerId={myPlayerId} />
    </>
  );
}

// ──────────────────────────────────────────────
// Shared board rendering
// ──────────────────────────────────────────────
function BoardView({ state, fruitCounts, bellActive, myPlayerId, isOnline, onFlip, onRing, onContinue, onHome }) {
  const { players, currentPlayerIndex, totalPlayers } = state;
  const numPlayers = players.length;
  const compact = numPlayers >= 3;

  // Play card flip sound whenever a new card lands on the table
  // supports both flipCount (online) and flipAnimKey (local)
  const flipCounter = state.flipCount ?? state.flipAnimKey ?? 0;
  const prevFlipCounter = useRef(flipCounter);
  useEffect(() => {
    if (flipCounter > prevFlipCounter.current) playCardFlip();
    prevFlipCounter.current = flipCounter;
  }, [flipCounter]);

  // Reorder players so "me" is always at the bottom (index 0)
  const layout = getLayoutPlayers(players, myPlayerId);
  const bottomPlayer = layout[0]; // always me
  const topPlayer = layout[1];
  const sideLeft = numPlayers >= 3 ? layout[2] : null;
  const sideRight = numPlayers >= 4 ? layout[3] : null;

  const isMyTurn = currentPlayerIndex === myPlayerId;

  return (
    <div className={`board${compact ? ' board--compact' : ''}`}>
      {/* Top Player */}
      <div className="board__top">
        <PlayerArea
          player={topPlayer}
          isCurrentTurn={currentPlayerIndex === topPlayer.id}
          isBottom={false}
          isHuman={isOnline ? false : !topPlayer.isAI}
          flipAnimKey={topPlayer.tableCards.length}
          showFlipHint={!isOnline && currentPlayerIndex === topPlayer.id && !topPlayer.isAI}
          onFlip={isOnline ? () => {} : onFlip}
          compact={compact}
        />
      </div>

      {compact ? (
        <>
          {/* 3-4 player: center controls in a compact horizontal strip */}
          <div className="board__center-strip">
            <div className="board__strip-row">
              <FruitCounter fruitCounts={fruitCounts} totalPlayers={totalPlayers} />
              <BellButton
                onRing={onRing}
                disabled={!bellActive || state.phase === 'bell_result'}
              />
            </div>
            <div className="board__message">{state.message}</div>
          </div>

          {/* Side players get their own full-width row */}
          <div className="board__sides">
            {sideLeft && (
              <SidePlayer
                player={sideLeft}
                isCurrentTurn={currentPlayerIndex === sideLeft.id}
                flipAnimKey={sideLeft.tableCards.length}
                onFlip={isOnline && currentPlayerIndex !== myPlayerId ? null : onFlip}
                isOnline={isOnline}
                expanded
              />
            )}
            {sideRight && (
              <SidePlayer
                player={sideRight}
                isCurrentTurn={currentPlayerIndex === sideRight.id}
                flipAnimKey={sideRight.tableCards.length}
                onFlip={isOnline && currentPlayerIndex !== myPlayerId ? null : onFlip}
                isOnline={isOnline}
                expanded
              />
            )}
          </div>
        </>
      ) : (
        /* 2-player: original middle row */
        <div className="board__middle">
          <div className="board__middle-spacer" />
          <div className="board__center">
            <FruitCounter fruitCounts={fruitCounts} totalPlayers={totalPlayers} />
            <BellButton
              onRing={onRing}
              disabled={!bellActive || state.phase === 'bell_result'}
            />
            <div className="board__message">{state.message}</div>
          </div>
          <div className="board__middle-spacer" />
        </div>
      )}

      {/* Bottom Player (always "me") */}
      <div className="board__bottom">
        <PlayerArea
          player={bottomPlayer}
          isCurrentTurn={isMyTurn}
          isBottom
          isHuman={!bottomPlayer.isAI}
          flipAnimKey={bottomPlayer.tableCards.length}
          showFlipHint={isMyTurn && !bottomPlayer.isAI}
          onFlip={onFlip}
          compact={compact}
        />
      </div>

      {state.phase === 'bell_result' && (
        <ResultOverlay
          bellResult={state.bellResult}
          players={players}
          onContinue={onContinue}
        />
      )}

      {isOnline && (
        <ChatOverlay players={players} myPlayerId={myPlayerId} />
      )}
    </div>
  );
}

// ──────────────────────────────────────────────
// Entry point: routes to local or online mode
// ──────────────────────────────────────────────
export default function GameBoard({ config, roomCode, myPlayerId, initialGameState, onHome }) {
  const isOnline = !!roomCode;

  if (isOnline) {
    return (
      <OnlineGameBoard
        roomCode={roomCode}
        myPlayerId={myPlayerId}
        initialGameState={initialGameState}
        onHome={onHome}
      />
    );
  }

  return <LocalGameBoard config={config} onHome={onHome} />;
}
