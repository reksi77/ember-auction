// Odette Vane, the Ash Broker: values a relic by points, set completion
// and denial, keeps a reserve for later lots, and telegraphs appetite.
import { SUITS } from './cards.js';
import { cardSum, cheapestRaise, handTotal, marginalGain, scoreOf, TARGET } from './state.js';

// How much this lot is worth to her, in bid-card value she will burn.
export function herValuation(st) {
  const relic = st.relics[st.round];
  let best = 0, bestSuit = null;
  for (const suit of SUITS) {
    const gain = marginalGain(st.odette, relic, suit.id);
    // Denial: what you would gain with your likeliest colour.
    const denial = Math.max(...SUITS.map((s) => marginalGain(st.you, relic, s.id)));
    const v = gain * 0.95 + denial * 0.22;
    if (v > best) { best = v; bestSuit = suit.id; }
  }
  const roundsLeft = 9 - st.round;
  const reserve = roundsLeft > 1 ? 6 + roundsLeft * 1.2 : 0;
  const budget = Math.max(0, handTotal(st.odette) - reserve);
  const desperation = scoreOf(st.you).total > scoreOf(st.odette).total + 8 ? 1.25 : 1;
  const cap = Math.min(budget, Math.round(best * desperation));
  return { cap, bestSuit };
}

// 1..5 flames shown to the player: honest, so she can be read and baited.
export function appetiteFlames(st) {
  const { cap } = herValuation(st);
  const relic = st.relics[st.round];
  const ratio = cap / Math.max(6, relic.points + 6);
  return Math.max(1, Math.min(5, Math.round(ratio * 5)));
}

// Her response to your bid: raise cheaply, burn the sealed bid on a
// set-completing lot, or fold and keep her cards.
export function herMove(st) {
  const { cap, bestSuit } = herValuation(st);
  const committed = cardSum(st.bid.herCards);
  const need = st.bid.amount;
  // Cards already committed stay in; she adds the cheapest top-up.
  const available = st.odette.hand.filter((c) => !st.bid.herCards.includes(c));
  const raise = cheapestRaise(available, need - committed, 1, bestSuit);
  if (raise && committed + raise.sum <= cap) {
    return { action: 'raise', cards: raise.cards, sealed: false };
  }
  if (st.odette.sealed && cap >= 14 && need < cap * 2) {
    const sealedRaise = cheapestRaise(available, Math.floor(need / 2) - committed, 1, bestSuit);
    if (sealedRaise && (committed + sealedRaise.sum) * 2 > need) {
      return { action: 'raise', cards: sealedRaise.cards, sealed: true };
    }
  }
  return { action: 'pass' };
}

// If you pass with no bid on the table, she takes it at her cheapest
// colouring card — folding is never free for you.
export function herCheapTake(st) {
  const { bestSuit } = herValuation(st);
  const sorted = [...st.odette.hand].sort((a, b) => a.value - b.value);
  const pick = sorted.find((c) => c.suit === bestSuit && c.value <= 5) || sorted[0];
  return pick ? [pick] : [];
}
export { TARGET };
