// Merchant sound slots. Every game event that should make a noise has a named slot, which plays audio/<id>.ogg (or .mp3 where Ogg can't play); a slot
// with no file stays silent. The list below is also the brief: docs/SOUNDS.md is written from it.
// v0.69: playback is Web Audio (decoded buffers through gain nodes): sliders work on iPhone, music ducks 4 dB under a stinger, battle one-shots vary
// pitch within 3%, loops are sample-exact, music fades and crosses over, and every slot preloads at the menu. Without Web Audio or fetch (a file opened
// from disk) the old element path plays the same slots.
(function (M) {
  const V = M.V21 = M.V21 || {};

  // [id, group, when it plays, what it is for, gain]: gain is the slot's level in the mix (1 = the file as made), times the Effects slider; docs/SOUNDS.md
  // gives the loudness each slot is made at.
  V.SOUNDS = [
    ['music-menu', 'Music', 'Every menu screen: the main menu, Play, Campaigns, Versus and the Collection', 'Loop, 1 to 2 min. Calm, merchant town at rest.'],
    ['music-market', 'Music', 'Your Planning phase (buying and playing cards)', 'Loop, 1 to 2 min. Thinking music: busy market, low energy so the timer feels like the pressure.'],
    ['music-battle', 'Music', 'Every fight: Caravan rounds, player fights and Excursions', 'Loop, 45 to 90 s. Driving; fights last 20 to 60 s.'],
    ['music-boss', 'Music', 'Boss fights: the boss Excursions (turn 14 on) and a campaign chapter\'s boss', 'Loop, 45 to 90 s. The battle theme with more weight.'],

    ['stinger-victory', 'Stinger', 'You win the game', '3 to 6 s fanfare. Music stops under it.'],
    ['stinger-defeat', 'Stinger', 'You lose the game', '3 to 6 s.'],
    ['stinger-round-win', 'Stinger', 'The result card after a fight you won', '1 to 2 s.'],
    ['stinger-round-loss', 'Stinger', 'The result card after a fight you lost or that timed out', '1 to 2 s.'],
    ['stinger-level-up', 'Stinger', 'Your Leader reaches a new level (+1 unit cap)', '1 to 2 s, bright.'],
    ['stinger-boss', 'Stinger', 'A boss Excursion\'s Planning phase opens (the boss is coming)', '2 to 3 s, ominous.'],
    ['stinger-chapter', 'Stinger', 'A campaign title card opens: a chapter begins, or the story moves on along the road', '2 to 4 s, the campaign\'s theme in brief; the loading bar under it takes 3.5 s.'],

    ['ui-tap', 'Interface', 'Any button', 'Under 80 ms and quiet: it plays a lot.', 0.6],
    ['ui-open', 'Interface', 'A card zoom or info popup opens', 'Under 200 ms, paper or parchment.'],
    ['ui-close', 'Interface', 'A card zoom or info popup closes', 'Under 150 ms, the reverse of ui-open.', 0.8],
    ['ui-deny', 'Interface', 'A tap that cannot happen (not enough Gold, the unit cap, Hero slots full)', 'Under 150 ms, a dull wood knock.'],
    ['turn-start', 'Interface', 'Start of Turn: the turn card shows what arrived', 'Under 1 s, a bell or horn.'],
    ['gold-gain', 'Interface', 'Gold arrives (Start of Turn income, sales, a bounty)', 'Under 0.5 s, coins.'],
    ['gold-spend', 'Interface', 'Gold leaves your purse: a story spend you Pay for, or a buy in the Planning phase while the Gold tile counts down', 'Under 0.5 s, coins set down on a counter, lower than gold-gain. Until it has a file it plays gold-gain pitched down.'],
    ['upkeep', 'Interface', 'The End Phase: Upkeep is due', 'Under 0.5 s, coins out, heavier than card-sell.'],
    ['debt', 'Interface', 'You owe the Royal Coffers: Upkeep is more than you can pay, or you start a turn in Debt', 'Under 1 s, a ledger slam or a low two-note warning.'],
    ['timer-tick', 'Interface', 'Each of the last 5 seconds of the Planning phase timer', 'Under 150 ms, a clock tick.'],
    ['timer-end', 'Interface', 'The Planning timer runs out and readies you', 'Under 0.6 s, a bell after the ticks.'],
    ['ready', 'Interface', 'You press Ready', 'Under 0.5 s.'],
    ['countdown-tick', 'Interface', 'The 3, 2, 1 before a fight', 'Under 0.3 s.'],
    ['countdown-go', 'Interface', 'START: the fight begins', 'Under 1 s, a war horn or drum hit.'],
    ['monster-roar', 'Interface', 'START of a Monster round, over countdown-go', 'Under 1 s, 3 variations (beast, undead, humanoid).'],

    ['card-draw', 'Cards', 'You buy a draw', 'Under 0.5 s, card slide.'],
    ['mulligan', 'Cards', 'A new opening hand', 'Under 0.6 s, a shuffle into card slides.'],
    ['card-play-army', 'Cards', 'You play an Army, Hero or Civilian', 'Under 0.7 s, boots or armour.'],
    ['card-play-structure', 'Cards', 'You place a Structure (it starts under construction)', 'Under 1 s, hammer or building.'],
    ['card-play-spell', 'Cards', 'You play Technology, Magic, Economy or a Comeback card', 'Under 1 s.'],
    ['stack-max', 'Cards', 'A Stack reaches Max Stack', 'Under 1 s, a satisfying lock-in.'],
    ['card-sell', 'Cards', 'You sell a card', 'Under 0.5 s, coins out.'],
    ['bench', 'Cards', 'A Stack goes to the bench or back to the battlefield', 'Under 0.3 s.'],
    ['train', 'Cards', 'You Train your Leader (Gold for XP) without a level-up', 'Under 0.5 s.'],
    ['operation', 'Cards', 'A Structure\'s Operation is used (Repair, Haggle, Sharpen, Hire, the Engineering Bay, Raise Cathedral)', 'Under 0.5 s, a stamp and a drawer.'],
    ['resource-use', 'Cards', 'A Resource active is used', 'Under 0.5 s.'],
    ['dice-roll', 'Cards', 'Night Raid dice roll', 'Under 1 s.'],
    ['decree', 'Cards', 'A Royal Decree is issued (Levy, Tax or Muster)', 'Under 0.6 s, a herald horn into a seal stamp. Until it has a file it plays card-play-spell.'],
    ['disable', 'Cards', 'A Disable lands, on you or by you, as the fight comes in', 'Under 0.5 s, a chain wrap into a padlock click. Until it has a file it plays card-play-spell.'],
    ['captive', 'Cards', 'A Captive card comes to hand after a won player fight (Take Captives)', 'Under 0.5 s, chains and a shackle snap. Until it has a file it plays card-draw.'],

    ['hit-physical', 'Battle', 'A physical hit lands', 'Under 200 ms. Plays very often: keep it short, with 3 to 4 variations if you like (see below).', 0.7],
    ['hit-fire', 'Battle', 'Fire damage lands', 'Under 300 ms.', 0.7],
    ['hit-frost', 'Battle', 'Frost damage lands', 'Under 300 ms.', 0.7],
    ['hit-shadow', 'Battle', 'Umbral damage lands', 'Under 300 ms.', 0.7],
    ['hit-holy', 'Battle', 'Light damage lands', 'Under 300 ms.', 0.7],
    ['hit-nature', 'Battle', 'Nature damage lands', 'Under 300 ms.', 0.7],
    ['hit-arcane', 'Battle', 'Arcane damage lands (and any magic with no school)', 'Under 300 ms.', 0.7],
    ['hit-blocked', 'Battle', 'A hit is fully blocked by Armor or Magic Resist', 'Under 200 ms, a clank.', 0.7],
    ['hit-crit', 'Battle', 'A Critical Strike lands (plays over the hit sound, v0.44)', 'Under 300 ms, a sharp crack.', 0.9],
    ['charge', 'Battle', 'A Raiding Party or Hired Lancer lands its Charge (the first attack, doubled)', 'Under 400 ms, hooves into the hit.'],
    ['heal', 'Battle', 'A unit is healed', 'Under 400 ms.'],
    ['drain', 'Battle', 'A drain lands (Soul Drain, Soul Siphon, Soul Harvest, the Mire Leech)', 'Under 400 ms, plays with the Umbral hit and the heal.'],
    ['cast', 'Battle', 'A unit casts its Focus ability', 'Under 600 ms, a whoosh before the effect.'],
    ['cast-leader', 'Battle', 'A Leader casts its ability (in place of cast)', 'Under 600 ms, a deeper whoosh with a tonal tail.'],
    ['buff', 'Battle', 'Allies gain Armor or Attack (Shield the King, Stone Oath, Pay Day, War Cry, Culling Edge)', 'Under 300 ms, a metal shimmer upward.'],
    ['debuff', 'Battle', 'Enemies are slowed, silenced or stopped (Entangling Roots, Bought Loyalty, Dirge, the Siren)', 'Under 400 ms, a downward smear.'],
    ['stun', 'Battle', 'Enemies are stunned (Pathbreaker, Ground Slam)', 'Under 300 ms, a stone crack and a ring.'],
    ['leap', 'Battle', 'An Assassin or Leader leaps to its target (Shadowstep, Ambush)', 'Under 300 ms, a cloth whoosh and a landing.'],
    ['shield', 'Battle', 'A shield goes up (Shield Wall, Smoke Bomb)', 'Under 400 ms, a dome of air closing.'],
    ['bard-song', 'Battle', 'A Bard sings (in place of cast). Played at its own pitch, as it is in the music key', 'Under 1 s, a short phrase in the music key, 5 variations if you want one per Bard.'],
    ['taunt', 'Battle', 'A Taunt pulls an enemy', 'Under 400 ms, a roar, no words.'],
    ['aura', 'Battle', 'An aura pulses (King Dom, Paladins)', 'Under 500 ms, soft.'],
    ['death', 'Battle', 'A unit falls', 'Under 600 ms.'],
    ['spawn', 'Battle', 'A Token or summon joins the fight (Bonebound, Turrets, Hawks)', 'Under 500 ms.'],
    ['revive', 'Battle', 'A unit rises again', 'Under 800 ms.'],
    ['effect-strike', 'Battle', 'A Technology or effect strikes when the fight starts (Ballista, Trebuchet)', 'Under 800 ms.'],
    ['overtime', 'Battle', 'Overtime begins (45 s: more damage, heals halved)', 'Under 1 s, a warning.'],
    ['enrage', 'Battle', 'A unit becomes Enraged (a Retainer whose Leader falls, an Orc at half Health)', 'Under 0.5 s, a growl over a low drum. Until it has a file it plays buff.'],
    ['blaze', 'Battle', 'A unit reaches Blazing 3 (55% of its side\'s damage this fight), once a unit a fight', 'Under 0.5 s, a torch whoosh.'],
    ['volatile', 'Battle', 'A Volatile unit\'s blast goes off (splash damage around its target)', 'Under 0.5 s, a small blast; the hits it deals play their own sounds.'],
    ['post-damage', 'Battle', 'Your Trading Post (or the Caravan before turn 3) loses Health after a lost fight', 'Under 1 s, splintering wood over a low thud.'],
    ['post-built', 'Battle', 'End of turn 3: your Trading Post is built', 'Under 1.2 s, a hammer flourish into a bell.'],
    ['knockout', 'Battle', 'A Trading Post falls to 0 in Versus (yours or a rival\'s)', 'Under 1.5 s, a collapse and one tolling bell.'],

    ['scout-open', 'Run', 'An Excursion\'s Planning phase opens', 'Under 1 s.'],
    ['boon-pick', 'Run', 'You pick an Excursion boon', 'Under 1 s.'],
    ['hero-slot', 'Run', 'An Excursion has opened a Hero slot (the next turn card)', 'Under 1 s.'],
    ['effect-reveal', 'Run', 'The turn card shows a new roguelike effect for the coming fights', 'Under 1 s, weather or omen, up to 4 variations by kind.'],
    // v0.99 (Trade Route journey): route-spin, route-land and route-claim are retired with the wheel and the road claim (rows to retire in the Merchant
    // Sounds sheet).
    ['route-pick', 'Run', 'You set out on a road (the road ahead card)', 'Under 1 s, wagon or horse.'],
    ['resource-found', 'Run', 'A won Excursion completes the Trade Route and finds its Resource (the Route complete box over the boon pick)', 'Under 1.2 s, a small find: a chest lid and a bright chime.'],
    ['achievement', 'Run', 'An achievement is earned (its toast)', 'Under 1.2 s, a bright seal-stamp chime; quieter than the stingers.'],

    ['amb-menu-dusk', 'Ambience', 'The menus that show the dusk road behind them (the main menu, Play, Versus), under the menu music', 'Loop, about 60 s, stereo: crickets, light wind, a far wagon now and then. Plays on the Ambience slider.'],
  ];
  V.SOUND_IDS = V.SOUNDS.map(x => x[0]);
  const GROUP = {}, GAIN = {};
  V.SOUNDS.forEach(([id, g, , , gain]) => { GROUP[id] = g; GAIN[id] = gain === undefined ? 1 : gain; });
  V.SOUND_GAIN = GAIN;
  // Stand-ins: a slot with no file of its own plays another slot's file at this rate (none: that slot's own pitch), so a new slot is heard
  // before its sound is made and a split-off slot sounds as before until its file lands. gold-spend is the coin sound pitched down (0.8 is
  // about 4 semitones); enrage, decree, disable and captive play the sounds those moments used before they had slots.
  V.SOUND_STANDIN = { 'gold-spend': ['gold-gain', 0.8], enrage: ['buff'], decree: ['card-play-spell'], disable: ['card-play-spell'], captive: ['card-draw'] };

  // Variations: audio/hit-physical-2.ogg, -3 and -4 are picked at random with the main file if they exist.
  const VARIANTS = 4;
  // Battle sounds that can fire many times a second: at most one per slot every this many ms, and at most MAX_VOICES at once.
  const GAP_MS = 70, MAX_VOICES = 10;
  // Battle one-shots (not the overtime warning) play at a random rate within this much, so one file reads as several.
  const PITCH = 0.03;
  // A stinger ducks the music to this gain (about -4 dB) for its length; fades in seconds.
  const DUCK = 0.63, DUCK_IN = 0.15, DUCK_OUT = 0.4, FADE = 0.3;
  const pitched = id => GROUP[id] === 'Battle' && id !== 'overtime' && id !== 'bard-song' && id !== 'post-damage' && id !== 'post-built' && id !== 'knockout';
  const ducks = id => GROUP[id] === 'Stinger' || id === 'knockout';

  const S = M.sound = {
    base: 'audio/',
    // Four volume channels, set in Menu > Audio. Effects is every one-shot slot, Ambience and Dialogue take the slots in the
    // groups of those names (none yet: the Biome ambience loops and any voice lines play there once made), and Mute Music
    // silences the music without moving its slider.
    enabled: true, sfx: 0.8, music: 0.5, ambience: 0.6, dialogue: 0.8, musicMute: false,
    status: {},      // file name -> 'ok' | 'missing' | 'loading'
    voices: 0,
    mode: null,      // 'web' (Web Audio) or 'el' (<audio> elements), picked on first use
  };
  const els = {}, bufs = {}, last = {}, waiting = {};
  let exts = null, current = null, wanted = null, amb = null, ambWanted = null;
  let ctx = null, sfxBus = null, musicBus = null, duckBus = null, ambBus = null, dlgBus = null;
  // Which volume channel a one-shot slot plays on, and that channel's level now (0 when sound is off).
  const chanOf = id => GROUP[id] === 'Ambience' ? 'ambience' : GROUP[id] === 'Dialogue' ? 'dialogue' : 'sfx';
  const level = k => S.enabled ? S[k] : 0;
  const musicLevel = () => S.enabled && !S.musicMute ? S.music : 0;
  S.channelOf = chanOf;

  function extensions() {
    if (exts) return exts;
    let ogg = '';
    try { ogg = document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"'); } catch (e) { ogg = ''; }
    return (exts = ogg ? ['ogg', 'mp3'] : ['mp3', 'ogg']);
  }
  // Web Audio when the page can fetch its files (http or https) and the browser has an AudioContext; else elements.
  function mode() {
    if (S.mode) return S.mode;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    const http = typeof location !== 'undefined' && /^https?:$/.test(location.protocol) && typeof fetch === 'function';
    return (S.mode = AC && http ? 'web' : 'el');
  }
  function context() {
    if (ctx) return ctx;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    try { ctx = new AC(); } catch (e) { S.mode = 'el'; return null; }
    sfxBus = ctx.createGain(); sfxBus.gain.value = S.enabled ? S.sfx : 0; sfxBus.connect(ctx.destination);
    duckBus = ctx.createGain(); duckBus.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = musicLevel(); musicBus.connect(duckBus);
    ambBus = ctx.createGain(); ambBus.gain.value = level('ambience'); ambBus.connect(ctx.destination);
    dlgBus = ctx.createGain(); dlgBus.gain.value = level('dialogue'); dlgBus.connect(ctx.destination);
    return ctx;
  }
  // Load one file name (an id or an id with a -2 suffix) once. cb(x) on success (a buffer or an element), cb(null) when no file exists.
  function load(name, cb) {
    if (S.status[name] === 'ok') return cb(mode() === 'web' ? bufs[name] : els[name]);
    if (S.status[name] === 'missing') return cb(null);
    (waiting[name] = waiting[name] || []).push(cb);
    if (S.status[name] === 'loading') return;
    S.status[name] = 'loading';
    const list = extensions();
    const done = x => { S.status[name] = x ? 'ok' : 'missing'; if (x) { if (mode() === 'web') bufs[name] = x; else els[name] = x; } const w = waiting[name] || []; waiting[name] = []; w.forEach(f => f(x)); };
    if (mode() === 'web') {
      const c = context();
      if (!c) return loadEl(name, list, done);
      const tryExt = i => {
        if (i >= list.length) return done(null);
        fetch(S.base + name + '.' + list[i]).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('no file')))
          .then(ab => new Promise((res, rej) => { const p = c.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }))
          .then(buf => done(buf), () => tryExt(i + 1));
      };
      tryExt(0);
    } else loadEl(name, list, done);
  }
  function loadEl(name, list, done) {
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
    load(id, x => {
      if (!x) return cb(null);
      const names = [id];
      let pending = VARIANTS - 1;
      for (let k = 2; k <= VARIANTS; k++) load(id + '-' + k, v => { if (v) names.push(id + '-' + k); if (--pending === 0) { const n = names[Math.floor(Math.random() * names.length)]; cb(mode() === 'web' ? bufs[n] : els[n]); } });
    });
  }
  // Warm every slot's main file (variations load on the first play), so nothing arrives late. Called at the menu.
  S.preload = function () { V.SOUND_IDS.forEach(id => load(id, () => {})); };

  // A one-shot sound. Missing files and blocked autoplay are silent. opts.vol scales the slot's gain.
  S.play = function (id, opts) {
    const ch = chanOf(id);
    if (!level(ch)) return;
    const now = Date.now();
    if (last[id] && now - last[id] < GAP_MS) return;
    last[id] = now;
    const gain = Math.max(0, Math.min(1, (GAIN[id] === undefined ? 1 : GAIN[id]) * ((opts && opts.vol) || 1)));
    pick(id, x => {
      const alt = !x && !(opts && opts.rate) && V.SOUND_STANDIN[id];
      if (alt) { if (last[alt[0]] && now - last[alt[0]] < GAP_MS) return; last[alt[0]] = now; return pick(alt[0], y => play(y, alt[0], alt[1])); }
      play(x, id, opts && opts.rate);
    });
    function play(x, id, rate) {
      if (!x || S.voices >= MAX_VOICES) return;
      S.voices++;
      const free = () => { S.voices = Math.max(0, S.voices - 1); };
      if (mode() === 'web') {
        const c = context(); if (!c) return free();
        const src = c.createBufferSource(), g = c.createGain();
        src.buffer = x; g.gain.value = gain;
        if (rate) src.playbackRate.value = rate; else if (pitched(id)) src.playbackRate.value = 1 + (Math.random() * 2 - 1) * PITCH;
        src.connect(g); g.connect(ch === 'ambience' ? ambBus : ch === 'dialogue' ? dlgBus : sfxBus);
        src.onended = free;
        if (ducks(id) && current) duck(x.duration / src.playbackRate.value);
        try { src.start(); } catch (e) { free(); }
      } else {
        const v = x.cloneNode();
        v.volume = Math.max(0, Math.min(1, level(ch) * gain));
        if (rate) { v.preservesPitch = false; v.mozPreservesPitch = false; v.webkitPreservesPitch = false; v.playbackRate = rate; } // a stand-in sounds lower, not just slower
        v.addEventListener('ended', free, { once: true });
        v.addEventListener('error', free, { once: true });
        const p = v.play();
        if (p && p.catch) p.catch(free);
      }
    }
  };
  // Music dips under a stinger and comes back when it ends.
  function duck(seconds) {
    const t = ctx.currentTime, g = duckBus.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(DUCK, t + DUCK_IN);
    g.setValueAtTime(DUCK, t + Math.max(DUCK_IN, seconds));
    g.linearRampToValueAtTime(1, t + Math.max(DUCK_IN, seconds) + DUCK_OUT);
  }

  // Music: one looping track at a time. musicTo(null) stops it. Asking for the track already playing does nothing.
  // A switch crosses over: the old track fades out while the new one fades in (FADE seconds each).
  S.musicTo = function (id) {
    wanted = id || null;
    if (current && current.id === wanted && musicLevel()) return;
    if (current) { const old = current; current = null; fadeOut(old); }
    if (!wanted || !musicLevel()) return;
    const want = wanted;
    load(want, x => {
      if (!x || wanted !== want || (current && current.id === want)) return;
      if (mode() === 'web') {
        const c = context(); if (!c) return;
        const src = c.createBufferSource(), g = c.createGain();
        src.buffer = x; src.loop = true; src.connect(g); g.connect(musicBus);
        const t = c.currentTime;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + FADE);
        current = { id: want, src, g };
        try { src.start(); } catch (e) { current = null; }
      } else {
        const m = x.cloneNode();
        m.loop = true; m.volume = 0;
        current = { id: want, el: m };
        const p = m.play();
        if (p && p.catch) p.catch(() => { if (current && current.el === m) current.blocked = true; });
        fadeIn(m);
      }
    });
  };
  function fadeOut(track) {
    if (track.src) {
      const t = ctx.currentTime, g = track.g.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + FADE);
      try { track.src.stop(t + FADE + 0.05); } catch (e) { /* already stopped */ }
    } else {
      const el = track.el;
      const step = () => { if (el.volume > 0.05) { el.volume = Math.max(0, el.volume - 0.08); setTimeout(step, 40); } else { el.pause(); } };
      step();
    }
  }
  function fadeIn(el) {
    const step = () => { if (!current || current.el !== el) return; if (el.volume < musicLevel() - 0.05) { el.volume = Math.min(1, el.volume + 0.08); setTimeout(step, 40); } else el.volume = musicLevel(); };
    step();
  }
  // Ambience: one looping bed at a time on the Ambience slider (an Ambience slot), under the music. ambienceTo(null) stops it; asking for the
  // bed already playing does nothing; a switch fades the old bed out as the new one fades in.
  S.ambienceTo = function (id) {
    ambWanted = id || null;
    if (amb && amb.id === ambWanted && level('ambience')) return;
    if (amb) { const old = amb; amb = null; fadeOut(old); }
    if (!ambWanted || !level('ambience')) return;
    const want = ambWanted;
    load(want, x => {
      if (!x || ambWanted !== want || (amb && amb.id === want)) return;
      if (mode() === 'web') {
        const c = context(); if (!c) return;
        const src = c.createBufferSource(), g = c.createGain();
        src.buffer = x; src.loop = true; src.connect(g); g.connect(ambBus);
        const t = c.currentTime;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + FADE);
        amb = { id: want, src, g };
        try { src.start(); } catch (e) { amb = null; }
      } else {
        const m = x.cloneNode();
        m.loop = true; m.volume = level('ambience');
        amb = { id: want, el: m };
        const p = m.play();
        if (p && p.catch) p.catch(() => { if (amb && amb.el === m) amb.blocked = true; });
      }
    });
  };
  // Browsers block sound until the first tap. Music asked for before then starts on that tap.
  S.unlock = function () {
    if (ctx && ctx.state === 'suspended') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    if (current && current.blocked) { current.blocked = false; const p = current.el.play(); if (p && p.catch) p.catch(() => { current && (current.blocked = true); }); }
    if (amb && amb.blocked) { amb.blocked = false; const p = amb.el.play(); if (p && p.catch) p.catch(() => { amb && (amb.blocked = true); }); }
  };
  S.setVolumes = function (o) {
    if (o.enabled !== undefined) S.enabled = !!o.enabled;
    if (o.sfx !== undefined) S.sfx = o.sfx;
    if (o.music !== undefined) S.music = o.music;
    if (o.ambience !== undefined) S.ambience = o.ambience;
    if (o.dialogue !== undefined) S.dialogue = o.dialogue;
    if (o.musicMute !== undefined) S.musicMute = !!o.musicMute;
    if (ctx) {
      const t = ctx.currentTime;
      [[sfxBus, level('sfx')], [musicBus, musicLevel()], [ambBus, level('ambience')], [dlgBus, level('dialogue')]].forEach(([bus, v]) => {
        bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(v, t, 0.02); });
    }
    if (current && current.el) current.el.volume = musicLevel();
    const w = wanted; if (!musicLevel()) { if (current) { fadeOut(current); current = null; } wanted = w; } else S.musicTo(w);
    if (amb && amb.el) amb.el.volume = level('ambience');
    const aw = ambWanted; if (!level('ambience')) { if (amb) { fadeOut(amb); amb = null; } ambWanted = aw; } else S.ambienceTo(aw);
  };
  // The music track playing now (or null), and whether the browser is still waiting for a first tap to start it.
  S.bed = () => amb ? amb.id : null; // the ambience bed playing now, or null
  S.track = () => current ? { id: current.id, blocked: current.src ? !!(ctx && ctx.state === 'suspended') : !!current.blocked, paused: current.el ? current.el.paused : false } : null;
  // For the Sound slots page: find which files exist without playing them.
  S.check = function (id, cb) { load(id, x => cb(!!x)); };
})(globalThis.Merchant = globalThis.Merchant || {});
