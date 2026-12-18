# Ember Auction

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/reksi77/ember-auction/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/reksi77/ember-auction/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A 9-relic auction-duel card game: outbid Odette Vane, the Ash Broker, using your own hand as currency. Every card you win with is spent, so overpaying now starves later rounds. The suit of your highest bid card colours the relic you win — collect 3 relics of one colour for +10, or one of each of the 4 colours for a +12 rainbow. Once per match you may play your sealed bid to double a bid's value. First to 40 points, or the higher score after 9 relics, takes the vault.

Odette telegraphs how badly she wants each relic (1–5 flames) and her hand backs show value pips, so you can read her budget, bait her into overpaying, or fold cheap and keep your cards. Losing bids return to hand; only the winner pays.

## How to play

- Click cards (or keys 1–8) to build a bid; the total must beat the current bid.
- Enter / BID button to raise, P to pass, S to arm the once-per-match sealed bid (×2), R to restart, M to mute.
- You draw 1 card each round. Watch the set shelves: colour matters as much as points.

## Run

Open `game/index.html` in a browser (no network needed), or serve the folder:

    node serve.ts        # if present, else any static server
    # then open the printed local address

To produce the make.fun dossier (Node 22, standard library only):

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

Source layout: `game/cards.js` (suits, deck, relics), `game/state.js` (match state, scoring, subsets), `game/ai.js` (Odette), `game/render.js` (table), `game/input.js`, `game/audio.js`, `game/fx.js`, `game/main.js`, `game/style.css`.
