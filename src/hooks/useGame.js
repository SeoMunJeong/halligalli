import { useReducer, useCallback } from 'react';
import { dealCards } from '../utils/deck';
import {
  isBellConditionMet,
  getWinningFruits,
  nextActiveIndex,
  countActive,
  hasAnyTableCard,
  getFruitCounts,
} from '../utils/gameLogic';

function buildPlayers(playerSetups, hands) {
  return playerSetups.map((setup, i) => ({
    id: i,
    name: setup.name,
    isAI: setup.isAI,
    aiDifficulty: setup.aiDifficulty || 'medium',
    deck: hands[i],
    tableCards: [],
    eliminated: false,
  }));
}

function checkEliminations(players) {
  return players.map(p => ({
    ...p,
    eliminated: p.eliminated || (p.deck.length === 0 && p.tableCards.length === 0),
  }));
}

const initialState = {
  phase: 'idle', // idle | playing | bell_result | game_over
  players: [],
  currentPlayerIndex: 0,
  totalPlayers: 0,
  bellResult: null,
  winner: null,
  message: '',
  lastFlippedCard: null,
  flipAnimKey: 0,
};

function reducer(state, action) {
  switch (action.type) {
    case 'START_GAME': {
      const { playerSetups } = action;
      const hands = dealCards(playerSetups.length);
      const players = buildPlayers(playerSetups, hands);
      return {
        ...initialState,
        phase: 'playing',
        players,
        currentPlayerIndex: 0,
        totalPlayers: playerSetups.length,
        message: `${players[0].name}의 차례입니다`,
      };
    }

    case 'FLIP_CARD': {
      if (state.phase !== 'playing') return state;
      const idx = state.currentPlayerIndex;
      const players = state.players.map(p => ({ ...p, deck: [...p.deck], tableCards: [...p.tableCards] }));
      const player = players[idx];

      if (player.deck.length === 0) return state;

      const [flipped, ...restDeck] = player.deck;
      player.deck = restDeck;
      player.tableCards = [...player.tableCards, flipped];

      const nextIdx = nextActiveIndex(players, idx);
      const nextPlayer = players[nextIdx];

      return {
        ...state,
        players,
        currentPlayerIndex: nextIdx,
        lastFlippedCard: flipped,
        flipAnimKey: state.flipAnimKey + 1,
        message: `${nextPlayer.name}의 차례입니다`,
      };
    }

    case 'RING_BELL': {
      if (!hasAnyTableCard(state.players)) return state;
      if (state.phase === 'bell_result') return state;

      const { ringerId } = action;
      const players = state.players.map(p => ({
        ...p,
        deck: [...p.deck],
        tableCards: [...p.tableCards],
      }));
      const ringer = players[ringerId];
      const isCorrect = isBellConditionMet(players, state.totalPlayers);
      const winningFruits = isCorrect ? getWinningFruits(players, state.totalPlayers) : [];
      let message;

      if (isCorrect) {
        const allCards = players.flatMap(p => p.tableCards);
        players.forEach(p => { p.tableCards = []; });
        ringer.deck = [...ringer.deck, ...allCards];
        message = `🔔 정답! ${ringer.name}이(가) 카드 ${allCards.length}장 획득!`;
      } else {
        const targets = players.filter(p => !p.eliminated && p.id !== ringerId);
        const toGive = Math.min(targets.length, ringer.deck.length);
        if (toGive > 0) {
          const given = ringer.deck.splice(0, toGive);
          targets.forEach((p, i) => {
            if (given[i]) players[p.id].deck.push(given[i]);
          });
        }
        message = `❌ 오답! ${ringer.name}이(가) 각 플레이어에게 카드 1장씩 줍니다`;
      }

      const updated = checkEliminations(players);
      const active = countActive(updated);

      if (active <= 1) {
        const gameWinner = updated.find(p => !p.eliminated) || ringer;
        return {
          ...state,
          players: updated,
          phase: 'game_over',
          winner: gameWinner.id,
          message: `🏆 ${gameWinner.name} 승리!`,
          bellResult: { ringerId, isCorrect, message, winningFruits },
        };
      }

      // After correct bell, determine next turn: player after the one who LAST flipped
      // currentPlayerIndex was already advanced after last flip, so use it
      let nextIdx = state.currentPlayerIndex;
      if (updated[nextIdx]?.eliminated) {
        nextIdx = nextActiveIndex(updated, nextIdx - 1 < 0 ? updated.length - 1 : nextIdx - 1);
      }

      return {
        ...state,
        players: updated,
        phase: 'bell_result',
        bellResult: { ringerId, isCorrect, message, winningFruits },
        currentPlayerIndex: nextIdx,
        message,
        lastFlippedCard: null,
      };
    }

    case 'CONTINUE': {
      if (state.phase !== 'bell_result') return state;
      const { currentPlayerIndex, players } = state;
      const nextPlayer = players[currentPlayerIndex];
      return {
        ...state,
        phase: 'playing',
        bellResult: null,
        message: `${nextPlayer.name}의 차례입니다`,
      };
    }

    default:
      return state;
  }
}

export function useGame() {
  const [state, dispatch] = useReducer(reducer, initialState);

  const startGame = useCallback(playerSetups => {
    dispatch({ type: 'START_GAME', playerSetups });
  }, []);

  const flipCard = useCallback(() => {
    dispatch({ type: 'FLIP_CARD' });
  }, []);

  const ringBell = useCallback(ringerId => {
    dispatch({ type: 'RING_BELL', ringerId });
  }, []);

  const continueGame = useCallback(() => {
    dispatch({ type: 'CONTINUE' });
  }, []);

  const fruitCounts = state.phase !== 'idle' ? getFruitCounts(state.players) : null;
  const bellActive = hasAnyTableCard(state.players);

  return { state, fruitCounts, bellActive, startGame, flipCard, ringBell, continueGame };
}
