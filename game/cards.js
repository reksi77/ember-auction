// Suits, bid cards and the relic catalogue. A bid card's value is its
// currency; its suit is what colours a relic it helps win.
export const SUITS = [
  { id: 'ember', name: 'Ember', glyph: '▲', colour: '#ff7a3c', soft: '#ffd9c2' },
  { id: 'tide', name: 'Tide', glyph: '●', colour: '#3fa7ff', soft: '#cfe9ff' },
  { id: 'thorn', name: 'Thorn', glyph: '◆', colour: '#53d769', soft: '#d2f5d8' },
  { id: 'gilt', name: 'Gilt', glyph: '■', colour: '#ffcf3f', soft: '#fff0bd' },
];
export const suitById = (id) => SUITS.find((s) => s.id === id);

// Deterministic RNG so seeded screenshots and replays are stable.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let nextId = 1;
export function makeDeck(rand) {
  const deck = [];
  // Values 2..9, two copies of the cheap end, one of the dear end: 40 cards.
  for (const suit of SUITS) {
    for (const v of [2, 3, 3, 4, 4, 5, 6, 7, 8, 9]) {
      deck.push({ id: nextId++, suit: suit.id, value: v });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const RELICS = [
  { name: 'Cinder Crown', icon: '♛', points: 9, blurb: 'Still warm from the last coronation fire.' },
  { name: 'Moonlit Abacus', icon: '☾', points: 6, blurb: 'Counts debts nobody remembers owing.' },
  { name: 'The Ninth Key', icon: '⚷', points: 11, blurb: 'Opens a door the vault denies having.' },
  { name: 'Glass Leviathan', icon: '♆', points: 8, blurb: 'A sea monster, bottled at low tide.' },
  { name: 'Widow’s Compass', icon: '✦', points: 7, blurb: 'Always points at what was lost.' },
  { name: 'Amber Hourglass', icon: '⧗', points: 10, blurb: 'The sand falls upward on feast days.' },
  { name: 'Ivory Metronome', icon: '♩', points: 5, blurb: 'Keeps time for a silent orchestra.' },
  { name: 'Serpent Chalice', icon: '♜', points: 12, blurb: 'Drink deep; the snake approves.' },
  { name: 'Starfall Locket', icon: '★', points: 8, blurb: 'Holds one photograph of the sky.' },
  { name: 'Obsidian Harp', icon: '♪', points: 7, blurb: 'Plays only in a locked room.' },
  { name: 'Phoenix Ledger', icon: '♞', points: 9, blurb: 'Every page burned, every debt kept.' },
  { name: 'The Pale Auctioneer', icon: '☠', points: 12, blurb: 'A portrait that bids back.' },
];
export function drawRelics(rand, n) {
  const pool = [...RELICS];
  const out = [];
  while (out.length < n) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return out;
}
