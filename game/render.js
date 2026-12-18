// The auction table: both hands, the lot, live bids, shelves, set tracker.
import { SUITS, suitById } from './cards.js';
import { cardSum, handTotal, scoreOf, TARGET, ROUNDS } from './state.js';
import { isMuted } from './audio.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function faceCard(c, opts = {}) {
  const s = suitById(c.suit);
  return `<div class="card face ${opts.cls || ''}" data-card="${c.id}" style="--suit:${s.colour};--soft:${s.soft}"
    title="${s.name} ${c.value}">
    <span class="corner tl">${c.value}<i>${s.glyph}</i></span>
    <span class="pip">${s.glyph}</span>
    <span class="suit-name">${s.name}</span>
    <span class="corner br">${c.value}<i>${s.glyph}</i></span>
    ${opts.key ? `<span class="key">${opts.key}</span>` : ''}
  </div>`;
}
function backCard(c) {
  const s = suitById(c.suit);
  return `<div class="card back" style="--suit:${s.colour}" title="Odette holds a card worth ${c.value}">
    <span class="back-mark">✦</span>
    <span class="back-pips">${'•'.repeat(Math.min(9, c.value))}</span>
    <span class="back-val">${c.value}</span></div>`;
}
function shelf(player, who) {
  const sc = scoreOf(player);
  const items = player.shelf.map((r) => {
    const s = suitById(r.colour);
    return `<div class="relic-chip" style="--suit:${s.colour}" title="${esc(r.name)} — ${r.points} pts, ${s.name}, paid ${r.paid}">
      <span>${r.icon}</span><b>${r.points}</b><i>${s.glyph}</i></div>`;
  }).join('') || '<span class="empty-shelf">no relics yet</span>';
  const sets = SUITS.map((s) => {
    const n = sc.counts[s.id] || 0;
    return `<span class="set-dot ${n >= 3 ? 'done' : ''}" style="--suit:${s.colour}" title="${s.name}: ${n}/3 for +10">${s.glyph}${n}</span>`;
  }).join('');
  return `<div class="shelf ${who}"><div class="shelf-items">${items}</div>
    <div class="set-row">${sets}<span class="set-hint">3 of a colour +10 · all 4 +12</span></div></div>`;
}
function scoreBox(label, player, cls) {
  const sc = scoreOf(player);
  return `<div class="score-box ${cls}"><span class="score-label">${label}</span>
    <span class="score-num">${sc.total}</span><span class="score-sub">/ ${TARGET} · relics ${sc.base} + sets ${sc.setBonus}</span>
    <span class="sealed-state">${player.sealed ? '✉ sealed bid ready (×2)' : '✉ sealed bid spent'}</span></div>`;
}

export function render(st, root) {
  const relic = st.relics[Math.min(st.round, ROUNDS - 1)];
  const selCards = st.you.hand.filter((c) => st.selected.has(c.id));
  const selSum = cardSum(selCards) + cardSum(st.bid.youCards);
  const selTotal = selSum * (st.sealedArmed ? 2 : 1);
  const canBid = st.phase === 'bid' && selCards.length > 0 && selTotal > st.bid.amount;
  const flames = '🔥'.repeat(st.appetite) + '<span class="dim">' + '🔥'.repeat(5 - st.appetite) + '</span>';
  const herBid = st.bid.herCards.map((c) => faceCard(c, { cls: 'mini' })).join('');
  const yourBid = st.bid.youCards.map((c) => faceCard(c, { cls: 'mini' })).join('');

  let overlay = '';
  if (st.phase === 'title') overlay = titleOverlay();
  if (st.phase === 'reveal') overlay = revealOverlay(st);
  if (st.phase === 'over') overlay = overOverlay(st);

  root.innerHTML = `
  <div class="table">
    <header class="topbar">
      <div class="brand">EMBER AUCTION <span>outbid the Ash Broker · your hand is your money</span></div>
      <div class="lot-pill">LOT ${Math.min(st.round + 1, ROUNDS)} / ${ROUNDS} · first to ${TARGET}</div>
      <button class="ghost" data-act="mute">${isMuted() ? '🔇 sound off' : '🔊 sound on'} (M)</button>
    </header>

    <section class="rival-row">
      ${scoreBox('ODETTE VANE · THE ASH BROKER', st.odette, 'her')}
      <div class="her-hand">
        <div class="hand-label">her hand · ${st.odette.hand.length} cards · total value ${handTotal(st.odette)} (pips show value)</div>
        <div class="cards-row small">${st.odette.hand.map(backCard).join('')}</div>
      </div>
      <div class="appetite"><span class="app-label">her appetite for this lot</span>
        <span class="flames">${flames}</span>
        <span class="app-hint">${st.appetite >= 4 ? 'she will overpay — bait her' : st.appetite <= 2 ? 'she barely wants it — steal it cheap' : 'a fair fight; watch her pips'}</span></div>
      ${shelf(st.odette, 'her')}
    </section>

    <section class="centre">
      <div class="lot-card">
        <div class="lot-tag">NOW AUCTIONING · LOT ${Math.min(st.round + 1, ROUNDS)}</div>
        <div class="lot-icon">${relic.icon}</div>
        <div class="lot-name">${esc(relic.name)}</div>
        <div class="lot-pts">${relic.points} <small>POINTS</small></div>
        <div class="lot-blurb">${esc(relic.blurb)}</div>
        <div class="lot-colour">winner’s top bid suit colours it:<br>${SUITS.map((s) => `<span style="color:${s.colour}">${s.glyph} ${s.name}</span>`).join(' · ')}</div>
      </div>

      <div class="bid-arena">
        <div class="bid-side her-side">
          <div class="bid-who">ODETTE’S BID ${st.bid.leader === 'odette' ? '<b class="leading">LEADING</b>' : ''}${st.bid.herSealed ? ' <b class="sealed-tag">SEALED ×2</b>' : ''}</div>
          <div class="bid-cards">${herBid || '<span class="no-bid">no bid yet</span>'}</div>
          <div class="bid-amount">${st.bid.leader === 'odette' ? st.bid.amount : '—'}</div>
        </div>
        <div class="gavel ${st.phase === 'reveal' ? 'slam' : ''}">🔨<span>current bid<br><b>${st.bid.amount || '—'}</b></span></div>
        <div class="bid-side your-side">
          <div class="bid-who">YOUR BID ${st.bid.leader === 'you' ? '<b class="leading">LEADING</b>' : ''}${st.bid.youSealed ? ' <b class="sealed-tag">SEALED ×2</b>' : ''}</div>
          <div class="bid-cards">${yourBid || '<span class="no-bid">pick cards below, then BID</span>'}</div>
          <div class="bid-amount">${st.bid.leader === 'you' ? st.bid.amount : '—'}</div>
        </div>
        <div class="log">${st.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      </div>

      <div class="your-shelf-wrap">${scoreBox('YOU · THE EMBER BIDDER', st.you, 'you')}${shelf(st.you, 'you')}</div>
    </section>

    <section class="player-row">
      <div class="hand-label">your hand · ${st.you.hand.length} cards · total ${handTotal(st.you)} — winner pays, loser keeps · draw 1/lot</div>
      <div class="cards-row big">${st.you.hand.map((c, i) => faceCard(c, {
        key: i + 1, cls: `playable ${st.selected.has(c.id) ? 'selected' : ''} ${st.bid.youCards.includes(c) ? 'committed' : ''}`,
      })).join('')}</div>
      <div class="controls">
        <div class="sel-readout">selected <b>${selCards.length ? selTotal : 0}</b>${st.sealedArmed ? ' (sealed ×2)' : ''} ${st.bid.amount ? `· must beat <b>${st.bid.amount}</b>` : '· opening bid'}</div>
        <button class="btn bid-btn" data-act="bid" ${canBid ? '' : 'disabled'}>BID ${selCards.length ? selTotal : ''} ⏎</button>
        <button class="btn pass-btn" data-act="pass" ${st.phase === 'bid' ? '' : 'disabled'}>PASS (P)${st.bid.leader === 'odette' ? ' — she takes it' : ' — she takes it cheap'}</button>
        <button class="btn sealed-btn ${st.sealedArmed ? 'armed' : ''}" data-act="sealed" ${st.you.sealed && st.phase === 'bid' ? '' : 'disabled'}>✉ SEALED ×2 (S)${st.you.sealed ? '' : ' — spent'}</button>
        <button class="btn ghost" data-act="restart">↻ RESTART (R)</button>
      </div>
    </section>
    ${overlay}
    <div class="fx-host"></div>
  </div>`;
}

function titleOverlay() {
  return `<div class="overlay"><div class="panel title-panel">
    <div class="title-suits">${SUITS.map((s) => `<span style="color:${s.colour}">${s.glyph}</span>`).join('')}</div>
    <h1>EMBER AUCTION</h1>
    <p class="tagline">Nine relics. One rival. <b>Your hand is your money.</b></p>
    <div class="rules">
      <div>🃏 <b>Bid with cards</b> — pick any combination; the winner <b>pays</b> those cards, the loser keeps theirs. Overpay now, starve later.</div>
      <div>🎨 <b>Suit colours the prize</b> — your highest bid card paints the relic. <b>3 of a colour +10</b>, <b>all 4 colours +12</b>, first to <b>40</b>.</div>
      <div>🔥 <b>Read Odette</b> — her appetite flames and hand pips are honest. Bait her on lots she craves; steal the ones she ignores.</div>
      <div>✉ <b>One sealed bid</b> per match doubles a bid. Fold (P) and she takes the lot cheap.</div>
    </div>
    <button class="btn big-btn" data-act="start">ENTER THE AUCTION ⏎</button>
    <p class="keys">keys 1–8 pick cards · Enter bid · P pass · S sealed · R restart · M mute</p>
  </div></div>`;
}
function revealOverlay(st) {
  const w = st.lastWin; const s = suitById(w.colour);
  const mine = w.winnerKey === 'you';
  return `<div class="overlay soft"><div class="panel reveal-panel ${mine ? 'won' : 'lost'}">
    <div class="reveal-icon" style="color:${s.colour}">${w.relic.icon}</div>
    <h2>${mine ? 'SOLD — TO YOU!' : 'SOLD — TO ODETTE'}</h2>
    <p><b>${esc(w.relic.name)}</b> · ${w.relic.points} pts · coloured <b style="color:${s.colour}">${s.glyph} ${s.name}</b> · paid ${w.paid} in cards</p>
    <p class="tally">You <b>${scoreOf(st.you).total}</b> — Odette <b>${scoreOf(st.odette).total}</b> · first to ${TARGET}</p>
    <button class="btn big-btn" data-act="next">${st.winner ? 'SEE THE FINAL TALLY ⏎' : `NEXT LOT ${st.round + 2} / ${ROUNDS} ⏎`}</button>
  </div></div>`;
}
function overOverlay(st) {
  const mine = st.winner === 'you';
  const y = scoreOf(st.you), o = scoreOf(st.odette);
  const row = (label, p, sc) => `<div class="tally-row"><span>${label}</span>
    <span>relics ${sc.base}</span><span>sets ${sc.setBonus}${sc.notes.length ? ` (${sc.notes.join(', ')})` : ''}</span>
    <span>spent ${p.spent}</span><b>${sc.total}</b></div>`;
  return `<div class="overlay"><div class="panel over-panel ${mine ? 'won' : 'lost'}">
    <div class="reveal-icon">${mine ? '♛' : '☠'}</div>
    <h2>${mine ? 'THE VAULT IS YOURS' : 'ODETTE TAKES THE VAULT'}</h2>
    <p class="tagline">${mine ? 'You outbid the Ash Broker and kept your nerve.' : 'She read your appetite better than you read hers.'}</p>
    ${row('YOU', st.you, y)}${row('ODETTE', st.odette, o)}
    <div class="final-shelves">${shelf(st.you, 'you')}${shelf(st.odette, 'her')}</div>
    <button class="btn big-btn" data-act="restart">AUCTION AGAIN (R)</button>
  </div></div>`;
}
