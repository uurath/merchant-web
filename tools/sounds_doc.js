// Writes docs/SOUNDS.md from the slot list in src/v21/sound.js. Run: node tools/sounds_doc.js
// tests/v21.js checks the file is up to date, so edit the list in sound.js and run this.
const fs = require('fs'), path = require('path');
require(path.join(__dirname, '..', 'src', 'v21', 'sound.js'));
const V = globalThis.Merchant.V21;
function soundsDoc() {
  const out = ['# Merchant sound slots', '',
    'From Jacob\'s audit answer 3 (Dec 2 2026): "Yes, absolutely", with sound last on the list. Every moment below has a slot. Put a file named after the slot in `audio/` (for example `audio/countdown-go.ogg`) and it plays there. Slots without a file are silent. Format notes are in `audio/README.md`. In the game, Menu > Sound slots plays each one and shows which files it found.',
    '', 'Lengths and moods are suggestions, not rules. Levels, formats and the FX chains are in the sound design guide (Dec 5 2026): one-shots are made to a loudness per slot, true peak -1 dBTP, and shipped as Ogg plus MP3. v0.69: the game plays through Web Audio, so the Effects and Music sliders work on iPhone, music ducks under a stinger, battle one-shots vary in pitch, and every slot loads at the menu.', ''];
  let group = null;
  V.SOUNDS.forEach(([id, g, when, hint, gain]) => {
    if (g !== group) { if (group) out.push(''); group = g; out.push('## ' + g, ''); }
    out.push('- **' + id + '**: ' + when + '.', '  - ' + hint + (gain !== undefined && gain !== 1 ? ' The game plays it at ' + Math.round(gain * 100) + '%.' : ''));
  });
  out.push('', V.SOUNDS.length + ' slots. This file is written by `node tools/sounds_doc.js` from `src/v21/sound.js`.', '');
  return out.join('\n');
}
module.exports = soundsDoc;
if (require.main === module) { fs.writeFileSync(path.join(__dirname, '..', 'docs', 'SOUNDS.md'), soundsDoc()); console.log('wrote docs/SOUNDS.md'); }
