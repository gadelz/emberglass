import test from 'node:test';
import assert from 'node:assert/strict';

import { createDuel, playCard, settleNight, startNextNight } from '../game/match-rules.mjs';
test('seeded duels deal distinct hands, four beacons and six lumen', () => {
  const a = createDuel(427);
  const b = createDuel(427);
  assert.deepEqual(a, b);
  assert.equal(a.hands[0].length, 5);
  assert.equal(a.hands[1].length, 5);
  assert.equal(new Set([...a.hands[0], ...a.hands[1]].map(c => c.uid)).size, 10);
  assert.equal(a.beacons.length, 4);
  assert.deepEqual(a.energy, [6, 6]);
  assert.equal(a.phase, 'play');
});
test('card placement pays its cost, reduces sparks and settles a beacon once', () => {
  const duel = createDuel(427);
  const card = duel.hands[0][0];
  const lane = 0;
  assert.equal(playCard(duel, 0, lane), true);
  assert.equal(duel.energy[0], 6 - card.cost + (card.suit === 1 ? 1 : 0));
  assert.equal(duel.actions[0], 2);
  duel.board[0][lane].push({ ...card, power: 99, suit: 0 });
  const before = duel.total[0];
  const points = settleNight(duel);
  assert.equal(points[0], 1);
  assert.equal(duel.total[0], before + 1);
  startNextNight(duel);
  assert.equal(duel.round, 2);
  assert.equal(duel.board[0].flat().length + duel.board[1].flat().length, 0);
  assert.deepEqual(duel.actions, [3, 3]);
});
