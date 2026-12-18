export const SUITS = [
  { id: 'cinder', name: 'Cinder', glyph: '▲', color: '#f5a575', rule: 'Kindle: +2 power when contested.' },
  { id: 'tide', name: 'Tide', glyph: '≈', color: '#85d8dc', rule: 'Flow: refund 1 lumen when played.' },
  { id: 'bloom', name: 'Bloom', glyph: '❧', color: '#bdd68c', rule: 'Root: lend +2 power to adjacent occupied lanes.' },
  { id: 'prism', name: 'Prism', glyph: '◇', color: '#c7b3f5', rule: 'Refract: +3 power away from its own beacon.' }
];

export const CARD_TYPES = [
  { id: 'flint', name: 'Flint Courier', suit: 0, cost: 1, power: 2, title: 'KINDLE', art: 'fox' },
  { id: 'kiln', name: 'Kiln Moth', suit: 0, cost: 2, power: 4, title: 'KINDLE', art: 'moth' },
  { id: 'regent', name: 'Coal Regent', suit: 0, cost: 3, power: 6, title: 'KINDLE', art: 'crown' },
  { id: 'skiff', name: 'Mist Skiff', suit: 1, cost: 1, power: 1, title: 'FLOW', art: 'boat' },
  { id: 'wake', name: 'Glasswake', suit: 1, cost: 2, power: 3, title: 'FLOW', art: 'fish' },
  { id: 'oracle', name: 'Brine Oracle', suit: 1, cost: 3, power: 5, title: 'FLOW', art: 'eye' },
  { id: 'seed', name: 'Seed Scribe', suit: 2, cost: 1, power: 1, title: 'ROOT', art: 'seed' },
  { id: 'cantor', name: 'Moss Cantor', suit: 2, cost: 2, power: 3, title: 'ROOT', art: 'stag' },
  { id: 'root', name: 'Root Warden', suit: 2, cost: 3, power: 5, title: 'ROOT', art: 'tree' },
  { id: 'shard', name: 'Shard Finch', suit: 3, cost: 1, power: 1, title: 'REFRACT', art: 'bird' },
  { id: 'mirror', name: 'Mirror Weaver', suit: 3, cost: 2, power: 3, title: 'REFRACT', art: 'spider' },
  { id: 'spire', name: 'Violet Spire', suit: 3, cost: 3, power: 5, title: 'REFRACT', art: 'tower' }
];

export function createDuel(seed = 427) {
  let randomState = Number(seed) >>> 0 || 427;
  const random = () => { randomState ^= randomState << 13; randomState ^= randomState >>> 17; randomState ^= randomState << 5; return (randomState >>> 0) / 4294967296; };
  const deck = Array.from({ length: 4 }, (_, copy) => CARD_TYPES.map(card => ({ ...card, uid: `${copy}-${card.id}` }))).flat();
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return {
    seed, round: 1, phase: 'play', turn: 0, winner: null,
    energy: [6, 6], actions: [3, 3], seals: [0, 0], total: [0, 0],
    hands: [deck.splice(0, 5), deck.splice(0, 5)], deck, discard: [],
    board: [Array.from({ length: 4 }, () => []), Array.from({ length: 4 }, () => [])],
    beacons: SUITS.map((suit, i) => ({ suit: i, name: suit.name, value: i === 1 ? 3 : 1 })),
    lastSuit: [-1, -1], history: [], log: ['The lanterns wake. Win three rounds to keep the dawn.'], intent: `Plans ${SUITS[deck[5].suit].glyph} ${deck[5].name} · lane 1`, result: null
  };
}
