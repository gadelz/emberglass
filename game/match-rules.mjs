import { SUITS, createDuel } from './duel-engine.mjs';

const MAX_ROUNDS = 3;
export function cardPower(state, card, lane, player) {
  const beacon = state.beacons[lane];
  let power = card.power;
  if (card.suit === 0 && beacon.value > 1) power += 2;
  if (card.suit === 3 && card.suit !== beacon.suit) power += 3;
  if (card.suit === 2) for (const near of [lane - 1, lane + 1]) if (near >= 0 && near < 4 && state.board[player][near].some(c => c.suit === 2)) power += 2;
  return power;
}
function scoreLane(state, lane) {
  const side = [0, 1].map(player => state.board[player][lane].reduce((n, c) => n + cardPower(state, c, lane, player), 0));
  if (side[0] === side[1]) return [0, 0];
  const winner = side[0] > side[1] ? 0 : 1;
  return winner === 0 ? [state.beacons[lane].value, 0] : [0, state.beacons[lane].value];
}
function scoreRound(state) {
  return Array.from({ length: 4 }, (_, lane) => scoreLane(state, lane)).reduce((a, s) => [a[0] + s[0], a[1] + s[1]], [0, 0]);
}
function gain(state, player, suit) {
  if (suit === 1) state.energy[player] = Math.min(9, state.energy[player] + 1);
}
export function setIntent(state) {
  const foe = 1 - state.turn;
  const options = state.hands[foe].filter(c => c.cost <= state.energy[foe]);
  if (!options.length) { state.intent = 'Rest · gather 2 lumen'; return; }
  const target = Array.from({ length: 4 }, (_, lane) => ({ lane, gap: Math.abs(state.board[foe][lane].reduce((n, c) => n + c.power, 0) - state.board[state.turn][lane].reduce((n, c) => n + c.power, 0)) + state.beacons[lane].value * 0.45 })).sort((a, b) => a.gap - b.gap)[0];
  const card = [...options].sort((a, b) => (b.power + (b.suit === state.beacons[target.lane].suit ? 2 : 0)) - (a.power + (a.suit === state.beacons[target.lane].suit ? 2 : 0)))[0];
  state.intent = `Plans ${SUITS[card.suit].glyph} ${card.name} · lane ${target.lane + 1}`;
}
export function playCard(state, index, lane, player = 0) {
  if (state.phase !== 'play' || player !== state.turn) return false;
  const card = state.hands[player][index];
  if (!card || lane < 0 || lane > 3 || card.cost > state.energy[player] || state.actions[player] <= 0) return false;
  state.hands[player].splice(index, 1);
  state.energy[player] -= card.cost;
  state.actions[player] -= 1;
  state.board[player][lane].push(card);
  state.lastSuit[player] = card.suit;
  state.history.push({ player, card, lane });
  gain(state, player, card.suit);
  state.log.unshift(`${player ? 'Rival' : 'You'} set ${card.name} at beacon ${lane + 1}.`);
  state.log.length = Math.min(3, state.log.length);
  return true;
}
function bestLane(state, card, player) {
  return Array.from({ length: 4 }, (_, lane) => {
    const own = state.board[player][lane].reduce((n, c) => n + cardPower(state, c, lane, player), 0);
    const enemy = state.board[1 - player][lane].reduce((n, c) => n + cardPower(state, c, lane, 1 - player), 0);
    const swing = Math.max(0, state.beacons[lane].value - (own > enemy ? 0.25 : 1.15));
    const adjacency = card.suit === 2 ? state.board[player].filter((cards, i) => Math.abs(i - lane) === 1 && cards.some(c => c.suit === 2)).length * 1.8 : 0;
    return { lane, value: (enemy >= own ? 2.2 : 0.4) + swing + adjacency + cardPower(state, card, lane, player) * 0.2 };
  }).sort((a, b) => b.value - a.value)[0].lane;
}
export function advanceTurn(state) {
  if (state.phase !== 'play') return false;
  if (state.actions[state.turn] > 0) { state.log.unshift('Spend the rest of your action sparks, or click END TURN.'); return false; }
  const player = state.turn;
  state.turn = 1 - player;
  if (state.turn === 0) {
    state.round += 1;
    if (state.round > MAX_ROUNDS || state.hands.every(hand => hand.length === 0)) { endDuel(state); return true; }
    state.energy = state.energy.map(e => Math.min(9, e + 2));
    state.actions = [3, 3];
    for (let side = 0; side < 2; side++) if (state.deck.length) state.hands[side].push(state.deck.shift());
    state.beacons = state.beacons.map((b, i) => ({ ...b, value: i === (state.round % 4) ? 4 : 1 }));
    state.log.unshift(`Round ${state.round}: fresh lanterns. Three action sparks. Choose where the light falls.`);
  } else setIntent(state);
  return true;
}
export function endDuel(state) {
  const score = state.total;
  state.result = { score: [...score], winner: score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1 };
  state.winner = state.result.winner;
  state.phase = 'over';
  state.log.unshift(state.winner === 0 ? 'Dawn is yours. The beacon constellation sings.' : state.winner === 1 ? 'The rival holds the last light. Try another line.' : 'An even horizon. Neither keeper yields.');
}
export function finishRound(state) { endDuel(state); }
export function settleNight(state) {
  const gain = scoreRound(state);
  state.total = state.total.map((score, player) => score + gain[player]);
  const night = state.round;
  if (night >= MAX_ROUNDS) endDuel(state);
  return gain;
}
export function startNextNight(state) {
  const night = state.round;
  state.history = state.history.filter(move => move.round !== night);
  state.board = [Array.from({ length: 4 }, () => []), Array.from({ length: 4 }, () => [])];
  state.round += 1;
  state.turn = 0;
  state.energy = state.energy.map(e => Math.min(9, e + 2));
  state.actions = [3, 3];
  for (let side = 0; side < 2; side++) if (state.deck.length) state.hands[side].push(state.deck.shift());
  state.beacons = SUITS.map((suit, i) => ({ suit: i, name: suit.name, value: i === (state.round % 4) ? 4 : 1 }));
  setIntent(state);
  state.log.unshift(`Night ${night} settled. New beacons rise · lumen +2.`);
}
export function takeRivalTurn(state) {
  if (state.phase !== 'play' || state.turn !== 1) return false;
  const options = state.hands[1].map((card, index) => ({ card, index })).filter(o => o.card.cost <= state.energy[1]).sort((a, b) => (b.card.power + (b.card.suit === state.beacons[0].suit ? 1 : 0)) - (a.card.power + (a.card.suit === state.beacons[0].suit ? 1 : 0)));
  if (!options.length) {
    state.energy[1] = Math.min(9, state.energy[1] + 2);
    state.actions[1] = 0;
  } else {
    const { card, index } = options[0];
    playCard(state, index, bestLane(state, card, 1), 1);
    if (!state.actions[1]) state.actions[1] = 0;
  }
  return true;
}
export function computeScore(state) { return scoreRound(state); }
export { createDuel, SUITS };
