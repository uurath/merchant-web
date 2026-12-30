// The parts of the screen suites. Each part opens pages of its own and needs nothing from the part before it, so CI plays them side by side
// (the "screens" job in .github/workflows/tests.yml; tests/changes.js checks that the job's list plays every part once).
//   node tests/ffa-shots.js                       every part, one after the other
//   PARTS=desktop,table node tests/ffa-shots.js   those two only
// A new block at the end of a suite, outside its screens, gets a part here and an `if (on('...'))` around it.
const SUITES = {
  'ui21-shots': ['phone', 'small-phone', 'desktop', 'extras'], // extras: the TCS gauge on a tall phone, a device set to reduce motion
  'ffa-shots': ['phone', 'small-phone', 'desktop', 'cards-phone', 'cards-desktop', 'table'], // cards: every card over the board; table: the knockout, the stuck rival, the walk-on
  'campaign-shots': ['phone', 'desktop'],
  'site-shots': ['phone'], // the folder GitHub Pages serves
};
// on(part) says whether this run plays the part, and prints how long each one took, so the job's list can be kept even.
module.exports = suite => {
  const names = SUITES[suite], want = (process.env.PARTS || '').split(',').map(s => s.trim()).filter(Boolean), odd = want.filter(n => !names.includes(n));
  if (odd.length) { console.error(`${suite} has no part called ${odd.join(' or ')}. Its parts: ${names.join(', ')}`); process.exit(2); }
  let now = '', at = 0;
  const lap = () => { if (now) console.log(`${suite} ${now}: ${Math.round((Date.now() - at) / 1000)} s`); now = ''; };
  process.on('exit', lap);
  return part => { if (!names.includes(part)) throw new Error(`${suite} asks for a part tests/shot-parts.js does not list: ${part}`);
    lap(); if (want.length && !want.includes(part)) return false; now = part; at = Date.now(); return true; };
};
module.exports.SUITES = SUITES;
