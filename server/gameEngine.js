// Pure game engine — no React dependencies, runs on server

const FRUITS = ['strawberry', 'banana', 'plum', 'lime'];

function createDeck() {
  const deck = [];
  let id = 0;
  const dist = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5];
  for (const fruit of FRUITS) {
    for (const count of dist) deck.push({ id: id++, fruit, count });
  }
  return shuffle(deck);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function dealCards(numPlayers) {
  const deck = createDeck();
  const hands = Array.from({ length: numPlayers }, () => []);
  deck.forEach((card, i) => hands[i % numPlayers].push(card));
  return hands;
}

function getFruitCounts(players) {
  const counts = {};
  FRUITS.forEach(f => (counts[f] = 0));
  players.forEach(p => {
    if (!p.eliminated && p.tableCards.length > 0) {
      const top = p.tableCards[p.tableCards.length - 1];
      counts[top.fruit] += top.count;
    }
  });
  return counts;
}

export function isBellConditionMet(players, totalPlayers) {
  const counts = getFruitCounts(players);
  return Object.values(counts).some(c => {
    if (totalPlayers >= 3) return c > 0 && c % 5 === 0;
    return c === 5;
  });
}

function getWinningFruits(players, totalPlayers) {
  const counts = getFruitCounts(players);
  return FRUITS.filter(f => {
    const c = counts[f];
    if (totalPlayers >= 3) return c > 0 && c % 5 === 0;
    return c === 5;
  });
}

function nextActiveIndex(players, currentIndex) {
  const n = players.length;
  let next = (currentIndex + 1) % n;
  let attempts = 0;
  while (players[next].eliminated && attempts < n) {
    next = (next + 1) % n;
    attempts++;
  }
  return next;
}

function countActive(players) {
  return players.filter(p => !p.eliminated).length;
}

function checkEliminations(players) {
  return players.map(p => ({
    ...p,
    eliminated: p.eliminated || (p.deck.length === 0 && p.tableCards.length === 0),
  }));
}

export function initGame(playerConfigs) {
  const hands = dealCards(playerConfigs.length);
  const players = playerConfigs.map((cfg, i) => ({
    id: i,
    name: cfg.name,
    socketId: cfg.socketId || null,
    isAI: cfg.isAI || false,
    aiDifficulty: cfg.aiDifficulty || 'medium',
    deck: hands[i],
    tableCards: [],
    eliminated: false,
  }));
  return {
    phase: 'playing',
    players,
    currentPlayerIndex: 0,
    totalPlayers: playerConfigs.length,
    bellResult: null,
    winner: null,
    message: `${players[0].name}의 차례입니다`,
    lastFlippedCard: null,
    flipCount: 0,
  };
}

export function flipCard(state) {
  if (state.phase !== 'playing') return state;
  const idx = state.currentPlayerIndex;
  const players = state.players.map(p => ({
    ...p, deck: [...p.deck], tableCards: [...p.tableCards],
  }));
  const player = players[idx];
  if (player.deck.length === 0) return state;

  const [flipped, ...rest] = player.deck;
  player.deck = rest;
  player.tableCards = [...player.tableCards, flipped];

  const nextIdx = nextActiveIndex(players, idx);
  return {
    ...state,
    players,
    currentPlayerIndex: nextIdx,
    lastFlippedCard: flipped,
    flipCount: state.flipCount + 1,
    message: `${players[nextIdx].name}의 차례입니다`,
  };
}

export function ringBell(state, ringerId) {
  if (state.phase !== 'playing') return state;
  const rid = Number(ringerId);
  if (!Number.isInteger(rid) || rid < 0 || rid >= state.players.length) return state;
  const hasTable = state.players.some(p => !p.eliminated && p.tableCards.length > 0);
  if (!hasTable) return state;

  const players = state.players.map(p => ({
    ...p, deck: [...p.deck], tableCards: [...p.tableCards],
  }));
  const ringer = players[rid];
  const isCorrect = isBellConditionMet(players, state.totalPlayers);
  const winningFruits = isCorrect ? getWinningFruits(players, state.totalPlayers) : [];
  let message;

  if (isCorrect) {
    const allCards = players.flatMap(p => p.tableCards);
    players.forEach(p => { p.tableCards = []; });
    ringer.deck = [...ringer.deck, ...allCards];
    message = `🔔 정답! ${ringer.name}이(가) 카드 ${allCards.length}장 획득!`;
  } else {
    const targets = players.filter(p => !p.eliminated && p.id !== rid);
    const toGive = Math.min(targets.length, ringer.deck.length);
    if (toGive > 0) {
      const given = ringer.deck.splice(0, toGive);
      targets.forEach((p, i) => { if (given[i]) players[p.id].deck.push(given[i]); });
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

  let nextIdx = state.currentPlayerIndex;
  if (updated[nextIdx]?.eliminated) {
    const prev = nextIdx - 1 < 0 ? updated.length - 1 : nextIdx - 1;
    nextIdx = nextActiveIndex(updated, prev);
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

export function continueGame(state) {
  if (state.phase !== 'bell_result') return state;
  const { currentPlayerIndex, players } = state;
  return {
    ...state,
    phase: 'playing',
    bellResult: null,
    message: `${players[currentPlayerIndex].name}의 차례입니다`,
  };
}
