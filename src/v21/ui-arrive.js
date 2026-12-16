// The walk-on: the establishing shot of a game. Once, before the first round, the Chips of the opening fight walk onto the battlefield as if they came
// along the road: yours up from the bottom edge, the other side down from the top, each side in its formation so no Chip crosses another, and they halt
// on their hexes. Then the turn 1 threat bubble shows. It plays once a game, has no Skip, and with Calm motion on everyone simply stands in place.
// Where it plays:
// - the turn 1 threat bubble (Versus, and a chapter whose turn 1 has no scripted intro): the walk runs when the bubble's turn comes, the bubble after it;
// - a storied chapter's turn 1 intro (ui-trail.js): its show beats walk the Chips on in place of their fade, so the script keeps its order and pace;
// - never on a trail chapter (its intros stage their own entrances), a resumed game or a ?noscenes test page.
// The state is app.arrive: { pending } from the new game until the walk starts, { plan } while Chips walk, null once done. Each walking Chip's entry in
// plan says how far off the edge it starts (dy, % of the board's height), when it sets off and for how long; the CSS (style21.css .arrive21) animates
// its top from there, with a negative delay after a redraw so a Chip never jumps back to the edge.
(function (M) {
  const LEAD = 250; // ms before your side sets off, so the scene card's curtain has cleared
  const WALK = 1300; // ms a side takes from off the edge to its hexes
  const FOE_AT = 450; // ms after your side sets off that the other side does
  const HOLD = 250; // ms everyone stands before the bubble shows
  const EDGE = 12; // % of the board's height past the edge where the nearest Chip starts
  const STEP = 320; // ms of one footfall (the bob, and the frames of a walk strip)
  const now = () => Date.now();

  // A new game: the walk waits for its turn (see the head of this file). eligible: the game opens on scene cards and is not a trail chapter.
  const fresh = (app, eligible) => { app.arrive = eligible ? { pending: true } : null; };
  const pending = app => !!(app.arrive && app.arrive.pending);
  const walking = app => !!(app.arrive && app.arrive.plan && now() < app.arrive.end);
  const close = app => { if (app.arrive) { if (app.arrive.timer) clearTimeout(app.arrive.timer); app.arrive = null; } };

  // Each Chip's walk: a side moves as one block, its nearest Chip starting EDGE % past the edge and the rest as far behind it as they stand behind it.
  // yOf(u): the Chip's place on the board, % of its height from the top.
  function plan(units, yOf, o) {
    const fast = !!o.fast, walk = fast ? 30 : WALK, t0 = now() + (o.lead === undefined ? (fast ? 0 : LEAD) : o.lead);
    const mine = units.filter(u => u.side === 0), foes = units.filter(u => u.side !== 0), out = {};
    if (mine.length) { const top = Math.min(...mine.map(yOf)); mine.forEach(u => { out[u.key] = { t0, dy: 100 + EDGE - top, dur: walk }; }); }
    if (foes.length) { const low = Math.max(...foes.map(yOf)), t1 = t0 + (mine.length ? (fast ? 10 : FOE_AT) : 0); foes.forEach(u => { out[u.key] = { t0: t1, dy: -(low + EDGE), dur: walk }; }); }
    const end = Math.max(t0, ...Object.values(out).map(e => e.t0 + e.dur));
    return { out, end };
  }

  // The board's turn 1 view (ui21.js boardHTML). CB: the opening fight on screen; front: the scene at the front of the queue. Returns 'hide' while the
  // scene cards before the walk cover the board (the Chips have not arrived yet), 'walk' while they walk, '' otherwise. Starts the walk when the
  // threat bubble's turn comes, and redraws (o.done) once everyone has arrived.
  function board(app, CB, front, o) {
    const A = app.arrive; if (!A || !CB || !app.s || app.s.turn !== 1) return walking(app) ? 'walk' : '';
    if (A.pending && front && (front.kind === 'story' || front.kind === 'route')) return 'hide';
    if (A.pending && front && front.kind === 'encounter') {
      if (o.calm) { close(app); return ''; }
      const P = plan(CB.result.start, o.yOf, o);
      app.arrive = { plan: P.out, end: P.end };
      app.arrive.timer = setTimeout(() => { app.arrive = null; if (o.done) o.done(); }, Math.max(0, P.end - now()) + (o.fast ? 0 : HOLD));
      return 'walk';
    }
    return walking(app) ? 'walk' : '';
  }

  // A storied chapter's turn 1 intro shows Chips (ui-trail.js show beat): they walk on instead of fading in, while the walk-on is still owed. Returns the
  // beat's length in ms, or 0 when they should fade in as usual. The intro may show your side and the foes in separate beats; each walks on its own.
  function scene(app, units, yOf, o) {
    const A = app.arrive; if (!A || !units.length || !app.s || app.s.turn !== 1 || o.calm) return 0;
    const P = plan(units, yOf, Object.assign({ lead: 0 }, o));
    app.arrive = { plan: Object.assign({}, A.plan || {}, P.out), end: Math.max(A.end || 0, P.end), scene: true };
    return Math.max(0, P.end - now());
  }

  // One Chip's look while it walks: its class and the style that starts it off the edge (ui21.js unitHTML). p: its place on the board. null: standing.
  function css(app, u, p) {
    const A = app.arrive, e = A && A.plan && A.plan[u.key]; if (!e) return null;
    const t = now() - e.t0; if (t >= e.dur) return null;
    const steps = Math.max(1, Math.round(e.dur / STEP));
    return { cls: ' arrive21', style: `;--ay:${(p.y + e.dy).toFixed(2)}%;--ad:${e.dur}ms;--adl:${-t}ms;--ap:${STEP}ms;--an:${steps};--aw:${Math.max(1, Math.round(steps / 2))}` };
  }

  M.ARRIVE = { LEAD, WALK, FOE_AT, HOLD, EDGE, STEP, fresh, pending, walking, close, plan, board, scene, css };
})(globalThis.Merchant = globalThis.Merchant || {});
