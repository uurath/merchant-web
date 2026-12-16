// The walk-on: the establishing shot of a game. Once, before the first round, the Chips of the opening fight walk onto the battlefield as if they came
// along the road: yours up from the bottom edge, the other side down from the top, hex by hex at a fight's own pace (rules.js moveTime a hex, the 1x
// speed), and they halt on their hexes. Then the turn 1 threat bubble shows. It plays once a game, has no Skip, and with Calm motion on everyone simply
// stands in place.
// Where it plays:
// - the turn 1 threat bubble (Versus, and a chapter whose turn 1 has no scripted intro): the walk runs when the bubble's turn comes, the bubble after it;
// - a storied chapter's turn 1 intro (ui-trail.js): its show beats walk the Chips on in place of their fade, so the script keeps its order and pace;
// - never on a trail chapter (its intros stage their own entrances), a resumed game or a ?noscenes test page.
// How a Chip walks: like a fight's move, one hex at a time, its Chip sliding to the next hex (the .u left/top transition) as the step is taken. A side
// marches as one block straight up (or down) its columns, so no Chip crosses another: its nearest Chip starts on the row just past the edge, the rest as
// far behind it as they stand behind it, and every Chip of the side takes the same number of steps.
// The state is app.arrive: { pending } from the new game until the walk starts, { plan } while Chips walk, null once done. Each walking Chip's entry in
// plan says when it sets off, how many hexes it walks, which way and how long a step takes; a timer redraws the board (renderBoardOnly) at every step.
(function (M) {
  const LEAD = 250; // ms before your side sets off, so the scene card's curtain has cleared
  const LAG = 0.5; // steps after your side sets off that the other side does
  const HOLD = 300; // ms everyone stands before the bubble shows
  const MOVE = 0.8; // s a hex when the engine gives none (rules.js moveTime)
  const now = () => Date.now();

  // One step in ms: the fight's moveTime at 1x, whatever fight speed is set (the walk-on is not a fight). FAST test pages: 10 ms.
  const stepOf = (app, fast) => fast ? 10 : Math.round(1000 * ((app.engine && app.engine.cfg && app.engine.cfg.moveTime) || MOVE));

  // A new game: the walk waits for its turn (see the head of this file). eligible: the game opens on scene cards and is not a trail chapter.
  const fresh = (app, eligible) => { app.arrive = eligible ? { pending: true } : null; };
  const pending = app => !!(app.arrive && app.arrive.pending);
  const walking = app => !!(app.arrive && app.arrive.plan && now() < app.arrive.end);
  const close = app => { const A = app.arrive; if (A) { if (A.timer) clearTimeout(A.timer); (A.ticks || []).forEach(clearTimeout); app.arrive = null; } };

  // Each Chip's walk. units: { key, side, c, r } on their hexes; o.rows: the board's rows; o.step: ms a hex; o.lead: ms before your side sets off.
  // Your side starts n rows below its hexes (n = rows - its nearest row) and walks n hexes up; the other side starts its farthest row + 1 above and walks down.
  function plan(units, o) {
    const step = o.step, t0 = now() + (o.lead === undefined ? (step <= 10 ? 0 : LEAD) : o.lead);
    const mine = units.filter(u => u.side === 0), foes = units.filter(u => u.side !== 0), out = {};
    if (mine.length) { const n = o.rows - Math.min(...mine.map(u => u.r)); mine.forEach(u => { out[u.key] = { t0, n, dir: 1, step }; }); }
    if (foes.length) { const n = Math.max(...foes.map(u => u.r)) + 1, t1 = t0 + (mine.length ? Math.round(step * LAG) : 0); foes.forEach(u => { out[u.key] = { t0: t1, n, dir: -1, step }; }); }
    const end = Math.max(t0, ...Object.values(out).map(e => e.t0 + e.n * e.step));
    return { out, end };
  }

  // The moments the board must redraw: every step a side takes, and each side's arrival (its Chips stand). tick: ui21.js renderBoardOnly.
  function ticks(P, tick) {
    const at = []; Object.values(P.out).forEach(e => { for (let i = 0; i <= e.n; i++) at.push(e.t0 + i * e.step); });
    return [...new Set(at)].sort((a, b) => a - b).map(t => setTimeout(tick, Math.max(0, t - now()) + 1));
  }

  // The board's turn 1 view (ui21.js boardHTML). CB: the opening fight on screen; front: the scene at the front of the queue. Returns 'hide' while the
  // scene cards before the walk cover the board (the Chips have not arrived yet), 'walk' while they walk, '' otherwise. Starts the walk when the
  // threat bubble's turn comes, steps it (o.tick) and redraws (o.done) once everyone has arrived.
  function board(app, CB, front, o) {
    const A = app.arrive; if (!A || !CB || !app.s || app.s.turn !== 1) return walking(app) ? 'walk' : '';
    if (A.pending && front && (front.kind === 'story' || front.kind === 'route')) return 'hide';
    if (A.pending && front && front.kind === 'encounter') {
      if (o.calm) { close(app); return ''; }
      const P = plan(CB.result.start, { rows: o.rows, step: stepOf(app, o.fast) });
      app.arrive = { plan: P.out, end: P.end, ticks: o.tick ? ticks(P, o.tick) : [] };
      app.arrive.timer = setTimeout(() => { close(app); if (o.done) o.done(); }, Math.max(0, P.end - now()) + (o.fast ? 0 : HOLD));
      return 'walk';
    }
    return walking(app) ? 'walk' : '';
  }

  // A storied chapter's turn 1 intro shows Chips (ui-trail.js show beat): they walk on instead of fading in, while the walk-on is still owed. Returns the
  // beat's length in ms, or 0 when they should fade in as usual. The intro may show your side and the foes in separate beats; each walks on its own.
  // The scene draws them where they start; the first step waits a frame (lead) so that start is on screen before they slide.
  function scene(app, units, o) {
    const A = app.arrive; if (!A || !units.length || !app.s || app.s.turn !== 1 || o.calm) return 0;
    const P = plan(units, { rows: o.rows, step: stepOf(app, o.fast), lead: o.fast ? 0 : 60 });
    app.arrive = { plan: Object.assign({}, A.plan || {}, P.out), end: Math.max(A.end || 0, P.end), scene: true, ticks: (A.ticks || []).concat(o.tick ? ticks(P, o.tick) : []) };
    return Math.max(0, P.end - now()) + (o.fast ? 0 : HOLD);
  }

  // One Chip while it walks (ui21.js unitHTML): at, the hex it is on or sliding to now (pos(c, row), off the board before it steps on); its class; and
  // its style: the slide takes one step (--mv), and a figure's walk strip loops a stride a step. null: it stands on its own hex.
  function css(app, u, pos) {
    const A = app.arrive, e = A && A.plan && A.plan[u.key]; if (!e) return null;
    const t = now() - e.t0; if (t >= e.n * e.step) return null;
    const took = t < 0 ? 0 : Math.min(e.n, Math.floor(t / e.step) + 1);
    return { at: pos(u.c, u.r + e.dir * (e.n - took)), cls: ' arrive21', style: `;--mv:${e.step}ms;--ap:${e.step}ms` };
  }

  M.ARRIVE = { LEAD, LAG, HOLD, MOVE, stepOf, fresh, pending, walking, close, plan, ticks, board, scene, css };
})(globalThis.Merchant = globalThis.Merchant || {});
