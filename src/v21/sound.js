// Merchant sound slots (audit item 3, from Jacob, Dec 2 2026: "Yes, absolutely", and sound goes last because he
// makes the sounds himself). Every game event that should make a noise has a named slot. A slot plays
// audio/<id>.ogg, or audio/<id>.mp3 where the browser can't play Ogg. A slot with no file stays silent, so the game
// works the same before any sound exists. The list below is also the brief: docs/SOUNDS.md is written from it.
(function (M) {
  const V = M.V21 = M.V21 || {};

  // [id, group, when it plays, what it is for (length and feel are suggestions)]
  V.SOUNDS = [
    ['music-menu', 'Music', 'Main menu, campaign map, gallery and the sim runner', 'Loop, 1 to 2 min. Calm, merchant town at rest.'],
    ['music-market', 'Music', 'Your Planning phase (buying and playing cards)', 'Loop, 1 to 2 min. Thinking music: busy market, low energy so the timer feels like the pressure.'],
    ['music-battle', 'Music', 'Every fight: Caravan rounds, player fights and Excursions', 'Loop, 45 to 90 s. Driving; fights last 20 to 60 s.'],
    ['music-boss', 'Music', 'The boss fight (the last Excursion, turn 14)', 'Loop, 45 to 90 s. The battle theme with more weight.'],

    ['stinger-victory', 'Stinger', 'You win the game', '3 to 6 s fanfare. Music stops under it.'],
    ['stinger-defeat', 'Stinger', 'You lose the game', '3 to 6 s.'],
    ['stinger-round-win', 'Stinger', 'The result card after a fight you won', '1 to 2 s.'],
    ['stinger-round-loss', 'Stinger', 'The result card after a fight you lost or that timed out', '1 to 2 s.'],
    ['stinger-level-up', 'Stinger', 'Your Leader reaches a new level (+1 unit cap)', '1 to 2 s, bright.'],
    ['stinger-boss', 'Stinger', 'The boss Excursion is scouted (the boss is coming)', '2 to 3 s, ominous.'],

    ['ui-tap', 'Interface', 'Any button', 'Under 80 ms and quiet: it plays a lot.'],
    ['ui-open', 'Interface', 'A card zoom or info popup opens', 'Under 200 ms, paper or parchment.'],
    ['turn-start', 'Interface', 'Start of Turn: the turn card shows what arrived', 'Under 1 s, a bell or horn.'],
    ['gold-gain', 'Interface', 'Gold arrives (Start of Turn income, sales)', 'Under 0.5 s, coins.'],
    ['timer-tick', 'Interface', 'Each of the last 5 seconds of the Market timer', 'Under 150 ms, a clock tick.'],
    ['ready', 'Interface', 'You press Ready', 'Under 0.5 s.'],
    ['countdown-tick', 'Interface', 'The 3, 2, 1 before a fight', 'Under 0.3 s.'],
    ['countdown-go', 'Interface', 'START: the fight begins', 'Under 1 s, a war horn or drum hit.'],

    ['card-draw', 'Cards', 'You buy a draw', 'Under 0.5 s, card slide.'],
    ['card-play-army', 'Cards', 'You play an Army, Hero or Civilian', 'Under 0.7 s, boots or armour.'],
    ['card-play-structure', 'Cards', 'You place a Structure (it starts under construction)', 'Under 1 s, hammer or building.'],
    ['card-play-spell', 'Cards', 'You play Technology, Magic, Economy or a Comeback card', 'Under 1 s.'],
    ['stack-max', 'Cards', 'A Stack reaches Max Stack', 'Under 1 s, a satisfying lock-in.'],
    ['card-sell', 'Cards', 'You sell a card', 'Under 0.5 s, coins out.'],
    ['train', 'Cards', 'You Train your Leader (Gold for XP) without a level-up', 'Under 0.5 s.'],
    ['dice-roll', 'Cards', 'Night Raid dice roll', 'Under 1 s.'],

    ['hit-physical', 'Battle', 'A physical hit lands', 'Under 200 ms. Plays very often: keep it short, with 3 to 4 variations if you like (see below).'],
    ['hit-fire', 'Battle', 'Fire damage lands', 'Under 300 ms.'],
    ['hit-frost', 'Battle', 'Frost damage lands', 'Under 300 ms.'],
    ['hit-shadow', 'Battle', 'Shadow damage lands', 'Under 300 ms.'],
    ['hit-holy', 'Battle', 'Holy damage lands', 'Under 300 ms.'],
    ['hit-nature', 'Battle', 'Nature damage lands', 'Under 300 ms.'],
    ['hit-arcane', 'Battle', 'Arcane damage lands (and any magic with no school)', 'Under 300 ms.'],
    ['hit-blocked', 'Battle', 'A hit is fully blocked by Armor or Magic Resist', 'Under 200 ms, a clank.'],
    ['hit-crit', 'Battle', 'A Critical Strike lands (plays over the hit sound, v0.44)', 'Under 300 ms, a sharp crack.'],
    ['heal', 'Battle', 'A unit is healed', 'Under 400 ms.'],
    ['cast', 'Battle', 'A unit casts its Focus ability', 'Under 600 ms, a whoosh before the effect.'],
    ['aura', 'Battle', 'An aura pulses (King Dom, Paladins)', 'Under 500 ms, soft.'],
    ['death', 'Battle', 'A unit falls', 'Under 600 ms.'],
    ['spawn', 'Battle', 'A Token or summon joins the fight (Thralls, Turrets, Hawks)', 'Under 500 ms.'],
    ['revive', 'Battle', 'A unit rises again', 'Under 800 ms.'],
    ['effect-strike', 'Battle', 'A Technology or effect strikes when the fight starts (Ballista, Trebuchet)', 'Under 800 ms.'],
    ['overtime', 'Battle', 'Overtime begins (30 s: more damage, heals halved)', 'Under 1 s, a warning.'],

    ['scout-open', 'Run', 'The Excursion scouting pick appears', 'Under 1 s.'],
    ['boon-pick', 'Run', 'You pick an Excursion boon', 'Under 1 s.'],
    ['route-spin', 'Run', 'The Trade Route wheel spins', '1 to 2 s.'],
    ['route-pick', 'Run', 'You set out on a road', 'Under 1 s, wagon or horse.'],
  ];
  V.SOUND_IDS = V.SOUNDS.map(x => x[0]);

  // Variations: audio/hit-physical-2.ogg, -3 and -4 are picked at random with the main file if they exist.
  const VARIANTS = 4;
  // Battle sounds that can fire many times a second: at most one per slot every this many ms, and at most MAX_VOICES at once.
  const GAP_MS = 70, MAX_VOICES = 10;

  const S = M.sound = {
    base: 'audio/',
    enabled: true, sfx: 0.8, music: 0.5,
    status: {},      // file name -> 'ok' | 'missing' | 'loading'
    voices: 0,
  };
  const els = {}, last = {}, waiting = {};
  let exts = null, current = null, wanted = null;

  function extensions() {
    if (exts) return exts;
    let ogg = '';
    try { ogg = document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"'); } catch (e) { ogg = ''; }
    return (exts = ogg ? ['ogg', 'mp3'] : ['mp3', 'ogg']);
  }
  // Load one file name (an id or an id with a -2 suffix) once. cb(el) on success, cb(null) when no file exists.
  function load(name, cb) {
    if (S.status[name] === 'ok') return cb(els[name]);
    if (S.status[name] === 'missing') return cb(null);
    (waiting[name] = waiting[name] || []).push(cb);
    if (S.status[name] === 'loading') return;
    S.status[name] = 'loading';
    const list = extensions();
    const done = el => { S.status[name] = el ? 'ok' : 'missing'; if (el) els[name] = el; const w = waiting[name] || []; waiting[name] = []; w.forEach(f => f(el)); };
    const tryExt = i => {
      if (i >= list.length || typeof Audio === 'undefined') return done(null);
      const a = new Audio();
      a.preload = 'auto';
      let settled = false;
      const ok = () => { if (settled) return; settled = true; a.removeEventListener('error', bad); done(a); };
      const bad = () => { if (settled) return; settled = true; tryExt(i + 1); };
      a.addEventListener('canplaythrough', ok, { once: true });
      a.addEventListener('loadeddata', ok, { once: true });
      a.addEventListener('error', bad, { once: true });
      a.src = S.base + name + '.' + list[i];
      try { a.load(); } catch (e) { bad(); }
    };
    tryExt(0);
  }
  // Variations are only looked for once the main file exists.
  function pick(id, cb) {
    load(id, el => {
      if (!el) return cb(null);
      const names = [id];
      let pending = VARIANTS - 1;
      for (let k = 2; k <= VARIANTS; k++) load(id + '-' + k, v => { if (v) names.push(id + '-' + k); if (--pending === 0) cb(els[names[Math.floor(Math.random() * names.length)]]); });
    });
  }

  // A one-shot sound. Missing files and blocked autoplay are silent.
  S.play = function (id, opts) {
    if (!S.enabled || !S.sfx) return;
    const now = Date.now();
    if (last[id] && now - last[id] < GAP_MS) return;
    last[id] = now;
    pick(id, el => {
      if (!el || S.voices >= MAX_VOICES) return;
      const v = el.cloneNode();
      v.volume = Math.max(0, Math.min(1, S.sfx * ((opts && opts.vol) || 1)));
      S.voices++;
      const free = () => { S.voices = Math.max(0, S.voices - 1); };
      v.addEventListener('ended', free, { once: true });
      v.addEventListener('error', free, { once: true });
      const p = v.play();
      if (p && p.catch) p.catch(free);
    });
  };

  // Music: one looping track at a time. music(null) stops it. Asking for the track already playing does nothing.
  S.musicTo = function (id) {
    wanted = id || null;
    if (current && current.id === wanted && S.enabled && S.music) return;
    if (current) { const old = current.el; current = null; fadeOut(old); }
    if (!wanted || !S.enabled || !S.music) return;
    const want = wanted;
    load(want, el => {
      if (!el || wanted !== want || (current && current.id === want)) return;
      const m = el.cloneNode();
      m.loop = true; m.volume = S.music;
      current = { id: want, el: m };
      const p = m.play();
      if (p && p.catch) p.catch(() => { if (current && current.el === m) current.blocked = true; });
    });
  };
  function fadeOut(el) {
    const step = () => { if (el.volume > 0.05) { el.volume = Math.max(0, el.volume - 0.08); setTimeout(step, 40); } else { el.pause(); } };
    step();
  }
  // Browsers block sound until the first tap. Music asked for before then starts on that tap.
  S.unlock = function () {
    if (current && current.blocked) { current.blocked = false; const p = current.el.play(); if (p && p.catch) p.catch(() => { current && (current.blocked = true); }); }
  };
  S.setVolumes = function (o) {
    if (o.enabled !== undefined) S.enabled = !!o.enabled;
    if (o.sfx !== undefined) S.sfx = o.sfx;
    if (o.music !== undefined) S.music = o.music;
    if (current) current.el.volume = S.music;
    const w = wanted; if (!S.enabled || !S.music) { if (current) { fadeOut(current.el); current = null; } wanted = w; } else S.musicTo(w);
  };
  // The music track playing now (or null), and whether the browser is still waiting for a first tap to start it.
  S.track = () => current ? { id: current.id, blocked: !!current.blocked, paused: current.el.paused } : null;
  // For the Sound slots page: find which files exist without playing them.
  S.check = function (id, cb) { load(id, el => cb(!!el)); };
})(globalThis.Merchant = globalThis.Merchant || {});
