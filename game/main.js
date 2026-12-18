// Match flow: your bid -> Odette answers -> gavel -> next lot.
// Seeded ?shot= states (cover/title/win/loss) render real table states
// for screenshots; normal play uses a random seed.
import { newMatch, startRound, settle, cardSum, scoreOf, ROUNDS } from './state.js';
import { appetiteFlames, herMove, herCheapTake } from './ai.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { sfx, toggleMute } from './audio.js';
import { confetti, pop } from './fx.js';
import { SUITS } from './cards.js';

const root = document.getElementById('app');
let st = newMatch();
let busy = false;
const draw = () => render(st, root);
const host = () => root.querySelector('.fx-host');

function begin(seed) {
  st = newMatch(seed); busy = false;
  st.round = 0; startRound(st);
  st.appetite = appetiteFlames(st);
  draw();
}
function nextLot() {
  if (st.winner) { st.phase = 'over'; draw();
    if (st.winner === 'you') { sfx.win(); confetti(host(), SUITS.map((s) => s.colour)); } else sfx.lose();
    return; }
  st.round++; startRound(st); st.appetite = appetiteFlames(st); busy = false; draw();
}
function finishLot(winnerKey) {
  const w = settle(st, winnerKey);
  sfx.gavel(); draw();
  if (winnerKey === 'you') { sfx.win(); pop(host(), `+${w.relic.points} pts`); }
}
function yourBid() {
  if (busy || st.phase !== 'bid') return;
  const cards = st.you.hand.filter((c) => st.selected.has(c.id));
  if (!cards.length) return;
  const total = (cardSum(st.bid.youCards) + cardSum(cards)) * (st.sealedArmed ? 2 : 1);
  if (total <= st.bid.amount) return;
  st.bid.youCards.push(...cards);
  if (st.sealedArmed) st.bid.youSealed = true;
  st.bid.amount = total; st.bid.leader = 'you';
  st.selected = new Set(); st.sealedArmed = false; busy = true;
  st.log = [`You bid ${total}${st.bid.youSealed ? ' (sealed ×2)' : ''}. Odette studies her pips…`];
  sfx.bid(); draw();
  setTimeout(() => {
    const move = herMove(st);
    if (move.action === 'raise') {
      st.bid.herCards.push(...move.cards);
      if (move.sealed) st.bid.herSealed = true;
      st.bid.amount = cardSum(st.bid.herCards) * (st.bid.herSealed ? 2 : 1);
      st.bid.leader = 'odette'; busy = false;
      st.log = [`Odette raises to ${st.bid.amount}${move.sealed ? ' — SEALED BID ×2!' : ''}. Beat it or pass.`];
      sfx.raise(); draw();
    } else {
      st.log = ['Odette folds. The gavel falls…'];
      draw(); setTimeout(() => finishLot('you'), 650);
    }
  }, 900);
}
function yourPass() {
  if (busy || st.phase !== 'bid') return;
  busy = true; sfx.pass();
  if (st.bid.leader === 'odette') {
    st.log = ['You pass. Odette takes the lot.']; draw();
    setTimeout(() => finishLot('odette'), 650);
  } else {
    st.bid.herCards = herCheapTake(st);
    st.bid.amount = cardSum(st.bid.herCards); st.bid.leader = 'odette';
    st.log = [`You fold — Odette takes it cheap for ${st.bid.amount}.`]; draw();
    setTimeout(() => finishLot('odette'), 800);
  }
}
const actions = {
  pick(id) {
    if (st.phase !== 'bid' || busy) return;
    const c = st.you.hand.find((x) => x.id === id);
    if (!c || st.bid.youCards.includes(c)) return;
    st.selected.has(id) ? st.selected.delete(id) : st.selected.add(id);
    sfx.pick(); draw();
  },
  pickIndex(i) { const c = st.you.hand[i]; if (c) actions.pick(c.id); },
  bid: yourBid, pass: yourPass,
  sealed() { if (st.you.sealed && st.phase === 'bid') { st.sealedArmed = !st.sealedArmed; sfx.pick(); draw(); } },
  start() { begin(); },
  next() { nextLot(); },
  restart() { begin(); },
  mute() { toggleMute(); draw(); },
  primary() {
    if (st.phase === 'title') begin();
    else if (st.phase === 'reveal') nextLot();
    else if (st.phase === 'over') begin();
    else yourBid();
  },
};
bindInput(root, actions);

// --- seeded screenshot states: genuine mid-match tables, fixed seed ---
function shotState(kind) {
  st = newMatch(20261218);
  const give = (p, idx, colour, paid) => p.shelf.push({ ...st.relics[idx], colour, paid });
  if (kind === 'title') { st.phase = 'title'; draw(); return; }
  // Play out four lots on paper so shelves, sets and scores are real.
  give(st.you, 0, 'ember', 11); give(st.odette, 1, 'tide', 6);
  give(st.you, 2, 'ember', 13); give(st.odette, 3, 'gilt', 9);
  give(st.you, 4, 'thorn', 7);
  st.round = 5; st.phase = 'bid';
  st.you.hand = st.you.hand.slice(0, 6); st.odette.hand = st.odette.hand.slice(0, 5);
  st.appetite = 4;
  // Odette leads at 11 with two face-up bid cards; you are building 13.
  st.bid.herCards = [st.odette.hand[0], st.odette.hand[1]];
  st.odette.hand = st.odette.hand.slice(2);
  st.bid.amount = cardSum(st.bid.herCards); st.bid.leader = 'odette';
  const embers = st.you.hand.filter((c) => c.suit === 'ember').sort((a, b) => b.value - a.value);
  const filler = [...st.you.hand].filter((c) => c !== embers[0]).sort((a, b) => a.value - b.value)
    .find((c) => embers[0].value + c.value > st.bid.amount && c.value < embers[0].value);
  st.selected = new Set([embers[0].id, filler.id]);
  st.log = [`Odette bids ${st.bid.amount} — she wants the ${st.relics[5].name}. Your Ember ${embers[0].value} on top would colour it Ember: a trio (+10)!`];
  if (kind === 'cover') { draw(); return; }
  // win / loss: full shelves and a final tally.
  give(st.odette, 5, 'tide', 12); give(st.you, 6, 'ember', 8);
  give(st.odette, 7, 'thorn', 14); give(st.you, 8, 'gilt', 9);
  if (kind === 'loss') { // hand her the rainbow + trio instead
    st.you.shelf = st.you.shelf.slice(0, 3);
    give(st.odette, 0, 'ember', 10);
  }
  st.you.spent = st.you.shelf.reduce((s, r) => s + r.paid, 0);
  st.odette.spent = st.odette.shelf.reduce((s, r) => s + r.paid, 0);
  st.round = ROUNDS - 1; st.phase = 'over';
  st.winner = scoreOf(st.you).total >= scoreOf(st.odette).total ? 'you' : 'odette';
  draw();
  if (kind === 'win') confetti(host(), SUITS.map((s) => s.colour));
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) shotState(shot); else draw();
