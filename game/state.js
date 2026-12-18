// Match state, scoring (relic points + colour sets) and bid arithmetic.
import { makeDeck, drawRelics, rng, SUITS } from './cards.js';

export const TARGET = 40;
export const ROUNDS = 9;

export function newMatch(seed = (Math.random() * 1e9) | 0) {
  const rand = rng(seed);
  const deck = makeDeck(rand);
  const deal = (n) => deck.splice(0, n);
  return {
    seed, rand, deck,
    relics: drawRelics(rand, ROUNDS),
    round: 0, phase: 'title', // title | bid | reveal | over
    you: { hand: deal(6), shelf: [], sealed: true, spent: 0 },
    odette: { hand: deal(6), shelf: [], sealed: true, spent: 0 },
    bid: { leader: null, amount: 0, youCards: [], herCards: [], youSealed: false, herSealed: false },
    selected: new Set(), sealedArmed: false,
    appetite: 3, log: [], lastWin: null, winner: null,
  };
}

export const cardSum = (cards) => cards.reduce((s, c) => s + c.value, 0);
export const handTotal = (p) => cardSum(p.hand);

// Colour of a winning bid = suit of its highest-value card.
export function bidColour(cards) {
  if (!cards.length) return null;
  return [...cards].sort((a, b) => b.value - a.value)[0].suit;
}

// Set bonuses: 3+ of one colour +10 (each extra +4), all 4 colours +12.
export function scoreOf(player) {
  const base = player.shelf.reduce((s, r) => s + r.points, 0);
  const counts = {};
  for (const r of player.shelf) counts[r.colour] = (counts[r.colour] || 0) + 1;
  let setBonus = 0; const notes = [];
  for (const suit of SUITS) {
    const n = counts[suit.id] || 0;
    if (n >= 3) { const b = 10 + (n - 3) * 4; setBonus += b; notes.push(`${suit.name} trio +${b}`); }
  }
  if (SUITS.every((s) => counts[s.id] >= 1)) { setBonus += 12; notes.push('Rainbow set +12'); }
  return { base, setBonus, total: base + setBonus, counts, notes };
}

// Marginal score gain if `player` wins this relic coloured `colour`.
export function marginalGain(player, relic, colour) {
  const before = scoreOf(player).total;
  const after = scoreOf({ shelf: [...player.shelf, { ...relic, colour }] }).total;
  return after - before;
}

// Cheapest subset of hand whose sum (×mult) beats `amount`, preferring
// `preferSuit` for the colouring card. Returns null if impossible.
export function cheapestRaise(hand, amount, mult = 1, preferSuit = null) {
  let best = null;
  const n = hand.length;
  for (let mask = 1; mask < (1 << n); mask++) {
    const cards = hand.filter((_, i) => mask & (1 << i));
    const sum = cardSum(cards);
    if (sum * mult <= amount) continue;
    const colourBonus = preferSuit && bidColour(cards) === preferSuit ? -1.5 : 0;
    const cost = sum + colourBonus + cards.length * 0.05;
    if (!best || cost < best.cost) best = { cards, sum, cost };
  }
  return best;
}

export function startRound(st) {
  st.bid = { leader: null, amount: 0, youCards: [], herCards: [], youSealed: false, herSealed: false };
  st.selected = new Set(); st.sealedArmed = false; st.phase = 'bid';
  if (st.round > 0) { // draw 1 each round after the first
    if (st.deck.length) st.you.hand.push(st.deck.pop());
    if (st.deck.length) st.odette.hand.push(st.deck.pop());
  }
  const r = st.relics[st.round];
  st.log = [`Lot ${st.round + 1}: ${r.name}, worth ${r.points} pts. Your bid.`];
}

// Settle the lot: winner pays their committed cards, loser takes theirs back.
export function settle(st, winnerKey) {
  const relic = st.relics[st.round];
  const winner = st[winnerKey];
  const cards = winnerKey === 'you' ? st.bid.youCards : st.bid.herCards;
  const colour = bidColour(cards) || 'ember';
  winner.hand = winner.hand.filter((c) => !cards.includes(c));
  winner.spent += cardSum(cards);
  if (winnerKey === 'you' && st.bid.youSealed) winner.sealed = false;
  if (winnerKey === 'odette' && st.bid.herSealed) winner.sealed = false;
  winner.shelf.push({ ...relic, colour, paid: cardSum(cards) });
  st.lastWin = { winnerKey, relic, colour, paid: cardSum(cards) };
  st.phase = 'reveal';
  const ys = scoreOf(st.you).total, os = scoreOf(st.odette).total;
  if (ys >= TARGET || os >= TARGET || st.round === ROUNDS - 1) {
    st.winner = ys === os ? (st.you.spent <= st.odette.spent ? 'you' : 'odette') : ys > os ? 'you' : 'odette';
  }
  return st.lastWin;
}
