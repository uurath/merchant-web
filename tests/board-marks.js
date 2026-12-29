/* What the figures on the hexes wear, read in the page by the screen suites (ui21-shots.js, ffa-shots.js, campaign-shots.js): page.evaluate(marks, where).
   While you plan (where 'plan') a unit wears its rank's badge, a Leader's level, a Stack's count and your pennant. In a fight, its countdown, under its
   result card and in a story scene on the hexes (where 'fight', 'after' or 'scene') none of them shows: the aura says who leads, who is a Hero and who
   is a Retainer. Returns what is wrong, in words, or ''. */
module.exports = function marks(where) {
  const A = window.Merchant._app21, bad = [], board = document.querySelector('.board');
  if (!board || board.classList.contains('tiles21')) return ''; // a town scene's people wear nothing and carry no aura
  const seen = el => !!el && el.checkVisibility({ checkVisibilityCSS: true }) && el.getBoundingClientRect().width > 0;
  const from = A.replay ? A.replay.units : where === 'after' ? A.lastUnits : null; // the fight's own units, so a rank is checked against the game, not the class
  const db = A.db, NAMES = { lead: 'a badge', n: 'a Stack count', lvl21: 'a level', pen: 'a pennant' };
  for (const u of board.querySelectorAll('.u')) {
    const who = u.dataset.u, on = Object.keys(NAMES).filter(c => seen(u.querySelector(':scope > .' + c)));
    const x = from && from[who], cls = ['leader', 'ret', 'hero'].find(c => u.classList.contains(c)) || '';
    const rank = x ? (x.leader || x.isLeader ? 'leader' : x.ret || x.isRetainer ? 'ret' : (db.cards[x.id] || {}).type === 'Hero' ? 'hero' : '') : cls;
    if (cls !== rank) bad.push(who + ' is drawn as ' + (cls || 'no rank') + ', not ' + (rank || 'no rank'));
    if (where === 'plan') {
      const n = +(u.dataset.sig || '').split('|')[1] || 1, count = u.querySelector(':scope > .n'); // the count the Chip was drawn from
      if (n > 1 && (!on.includes('n') || count.textContent !== 'x' + n)) bad.push(who + ' does not show its Stack of ' + n + ' while you plan');
      if (rank && !on.includes('lead')) bad.push(who + ' wears no badge while you plan');
      if (rank === 'leader' && !on.includes('lvl21')) bad.push(who + ' shows no level while you plan');
      if (u.classList.contains('mine') && !document.querySelector('.board.noshapes') && !on.includes('pen')) bad.push(who + ' has no pennant while you plan');
    } else if (on.length) bad.push(who + ' wears ' + on.map(c => NAMES[c]).join(', '));
    const fig = u.querySelector('.sfig21'); if (!fig) continue; // a portrait Chip: its frame's own glow
    const st = window.Merchant.UNIT_SPRITES[u.dataset.sig.split('|')[0]] || {}, light = rank === 'ret' ? 'retainer' : rank || st.g || ''; // a Leader or Hero who only stands by in a story scene keeps theirs
    const has = [...fig.classList].filter(c => /^a-/.test(c)).join(' '), want = light && 'a-' + light;
    if (has !== want) { bad.push(who + ' stands in ' + (has || 'no aura') + ', not ' + (want || 'none')); continue; }
    const g = fig.querySelector('.sglow'), gi = g && g.querySelector('img'), rim = getComputedStyle(fig.querySelector('.swin')).filter;
    if (u.classList.contains('dead')) { if (seen(g)) bad.push(who + ' has fallen and still glows'); continue; }
    if (!light) { if (g) bad.push(who + ' has a glow and no rank'); continue; }
    if (!seen(g) || !gi.naturalWidth || g.getBoundingClientRect().height < 10) bad.push(who + ' has no glow at its feet');
    if (!/drop-shadow/.test(rim)) bad.push(who + ' has no rim of light');
  }
  return bad.join('; ');
};
// Whether the board shows the fight's last frame (under its result card), so a suite asks for 'after' only then.
module.exports.lastFrame = function lastFrame() { const A = window.Merchant._app21; return !!(A.result && A.result.b && A.lastUnits && !A.replay && !A.countdown && !A.pendingReplay && !A.finalBoard && A.shownBattle === A.s.battleTurn); };
