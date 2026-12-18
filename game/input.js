// Mouse + keyboard: 1-8 pick, Enter bid/start/next, P pass, S sealed,
// R restart, M mute.
export function bindInput(root, actions) {
  root.addEventListener('click', (e) => {
    const card = e.target.closest('[data-card]');
    if (card) { actions.pick(+card.dataset.card); return; }
    const btn = e.target.closest('[data-act]');
    if (btn && !btn.disabled) actions[btn.dataset.act]?.();
  });
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '8') actions.pickIndex(+k - 1);
    else if (k === 'enter' || k === ' ') { e.preventDefault(); actions.primary(); }
    else if (k === 'p') actions.pass();
    else if (k === 's') actions.sealed();
    else if (k === 'r') actions.restart();
    else if (k === 'm') actions.mute();
  });
}
