// Writes docs/SOUNDS.md from the slot list in src/v21/sound.js. Run: node tools/sounds_doc.js
// tests/v21.js checks the file is up to date, so edit the list in sound.js and run this.
const fs = require('fs'), path = require('path');
require(path.join(__dirname, '..', 'src', 'v21', 'sound.js'));
const V = globalThis.Merchant.V21;
function soundsDoc() {
  const out = ['# Merchant sound slots', '',
    'From Jacob\'s audit answer 3 (Dec 2 2026): "Yes, absolutely", with sound last on the list. Every moment below has a slot. Put a file named after the slot in `audio/` (for example `audio/countdown-go.ogg`) and it plays there. Slots without a file are silent, except a few that play an older sound until theirs exists (the slot\'s line says which). Format notes are in `audio/README.md`. The developer console\'s `sounds` page plays each one and shows which files it found.',
    '', 'Lengths and moods are suggestions, not rules. Each slot\'s Ableton starting point, peak target and status live in the Merchant Sounds Google Sheet; files arrive as WAV and are converted to Ogg plus MP3 (true peak -1 dBTP). The game plays through Web Audio, so the Effects, Music and Ambience sliders work on iPhone, music ducks under a stinger, battle one-shots vary in pitch (bard-song excepted), an Ambience slot loops as a bed under the music, and every slot loads at the menu.', ''];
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
