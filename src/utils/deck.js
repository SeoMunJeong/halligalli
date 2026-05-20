export const FRUITS = ['strawberry', 'banana', 'plum', 'lime'];

export const FRUIT_EMOJI = {
  strawberry: '🍓',
  banana: '🍌',
  plum: '🍇',
  lime: '🍋',
};

export const FRUIT_NAME = {
  strawberry: '딸기',
  banana: '바나나',
  plum: '자두',
  lime: '라임',
};

export const FRUIT_COLOR = {
  strawberry: '#ff4d6d',
  banana: '#ffd60a',
  plum: '#9b5de5',
  lime: '#06d6a0',
};

// 4 fruits × 14 cards = 56 total
// Per fruit: 1×3, 2×3, 3×3, 4×3, 5×2 = 14
function createDeck() {
  const deck = [];
  let id = 0;
  const distribution = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5];

  for (const fruit of FRUITS) {
    for (const count of distribution) {
      deck.push({ id: id++, fruit, count });
    }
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

export function dealCards(numPlayers) {
  const deck = createDeck();
  const hands = Array.from({ length: numPlayers }, () => []);
  deck.forEach((card, i) => hands[i % numPlayers].push(card));
  return hands;
}
