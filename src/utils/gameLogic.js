import { FRUITS } from './deck';

export function getFruitCounts(players) {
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

export function getWinningFruits(players, totalPlayers) {
  const counts = getFruitCounts(players);
  return FRUITS.filter(f => {
    const c = counts[f];
    if (totalPlayers >= 3) return c > 0 && c % 5 === 0;
    return c === 5;
  });
}

export function nextActiveIndex(players, currentIndex) {
  const n = players.length;
  let next = (currentIndex + 1) % n;
  let attempts = 0;
  while (players[next].eliminated && attempts < n) {
    next = (next + 1) % n;
    attempts++;
  }
  return next;
}

export function countActive(players) {
  return players.filter(p => !p.eliminated).length;
}

export function hasAnyTableCard(players) {
  return players.some(p => !p.eliminated && p.tableCards.length > 0);
}

// AI reaction time in ms by difficulty
export const AI_REACTION = {
  easy: { min: 1500, max: 3000, hitRate: 0.70, falseRate: 0.12 },
  medium: { min: 700, max: 1500, hitRate: 0.85, falseRate: 0.06 },
  hard: { min: 250, max: 700, hitRate: 0.97, falseRate: 0.02 },
};

export function getAIBellDelay(difficulty) {
  const { min, max } = AI_REACTION[difficulty] || AI_REACTION.medium;
  return min + Math.random() * (max - min);
}

export function shouldAIRingBell(difficulty, isCorrectTime) {
  const config = AI_REACTION[difficulty] || AI_REACTION.medium;
  if (isCorrectTime) return Math.random() < config.hitRate;
  return Math.random() < config.falseRate;
}
