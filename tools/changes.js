// Change notes, one file per PR, so open PRs stop colliding on the same lines (from Jacob, Dec 13 2026: "every time i merge
// one the next one needs to be updated"). How to write one: docs/changes/README.md.
//
// A PR never edits the top of docs/CHANGELOG.md, the end of docs/ART-STYLE.md, the number in V.RULES_VERSION or the two
// contact sheets. It adds docs/changes/<branch>.md (and <branch>.art.md for art notes). After each merge the "Latest build"
// workflow runs `node tools/changes.js fold`, which moves the notes into the changelog and the art log, sets the rules
// version, deletes the notes, and the workflow redraws the sheets and commits that to main.
//
//   node tools/changes.js check          every note in docs/changes is well formed and src/v21 comments carry no history (CI data checks)
//   node tools/changes.js pr BASE        this PR is merge-friendly against BASE (CI, pull requests only)
//   node tools/changes.js fold           after a merge: fold the notes in, set the version, delete the notes
//   node tools/changes.js folded [V]     after the fold, before the push: the tree lost nothing and rules.js changed only its version (to V)
//   node tools/changes.js version        the version main will have once the waiting notes are folded
//
// tools/claims.js holds the numbers the open pull requests claim against main's and each other's, after each merge as well.
const fs = require('fs'), path = require('path'), cp = require('child_process');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'docs', 'changes');
const CHANGELOG = path.join(ROOT, 'docs', 'CHANGELOG.md');
const ARTLOG = path.join(ROOT, 'docs', 'ART-STYLE.md');
const RULES = path.join(ROOT, 'src', 'v21', 'rules.js');
const SHEETS = ['docs/art-sheet.png', 'docs/ui-icons-sheet.png']; // redrawn on main after each merge
const VERSION_LINE = /(V\.RULES_VERSION\s*=\s*')([^']*)(')/;
const NOTE_VERSION = /^Version:\s*(\S+)\s*$/i; // a note's first line; the folded guard counts lines of the same form
const rel = f => path.relative(ROOT, f).split(path.sep).join('/');

// Versions compare by parts, so 0.100 is after 0.99 (Jacob's ruling 2 A; the same rule as V.versionAtLeast).
const cmp = (a, b) => {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
};
const maxVersion = list => list.filter(Boolean).reduce((m, v) => (m === null || cmp(v, m) > 0 ? v : m), null);

// A note: docs/changes/<name>.md opens with "Version: 0.117" (or "Version: none") then a "## " heading and its text;
// docs/changes/<name>.art.md is a "## " heading and its text for the art log. README.md is the guide, never a note.
const noteFiles = (dir = DIR) => (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
  .filter(f => f.endsWith('.md') && f !== 'README.md').sort().map(f => path.join(dir, f));
const parse = (file, given) => {
  const name = path.basename(file), art = name.endsWith('.art.md');
  const text = (typeof given === 'string' ? given : fs.readFileSync(file, 'utf8')).replace(/\r\n/g, '\n'); // given: the note's text when it is not on disk (a map index is not one)
  const lines = text.split('\n'), errors = [];
  let version = null, i = 0;
  while (i < lines.length && !lines[i].trim()) i++;
  if (!art) {
    const m = NOTE_VERSION.exec(lines[i] || '');
    if (!m) errors.push(`${name}: the first line must be "Version: 0.117" (the version this PR claims) or "Version: none"`);
    else if (/^none$/i.test(m[1])) version = null;
    else if (/^\d+\.\d+$/.test(m[1])) version = m[1];
    else errors.push(`${name}: "${m[1]}" is not a version like 0.117 (or none)`);
    if (m) i++;
    while (i < lines.length && !lines[i].trim()) i++;
  }
  const body = lines.slice(i).join('\n').trim();
  if (!/^## \S/.test(body)) errors.push(`${name}: the note must start with a "## " heading${art ? '' : ' after the Version line'}`);
  if (/^# /m.test(body)) errors.push(`${name}: use "## " and deeper headings only`);
  if (!art && version && !new RegExp('^## .*\\bv' + version.replace('.', '\\.') + '\\b').test(body)) errors.push(`${name}: claims ${version} but its heading does not name v${version}`);
  return { file, name, art, version, body, errors };
};
const check = (dir = DIR) => noteFiles(dir).flatMap(f => parse(f).errors);

const rulesVersion = (src = fs.readFileSync(RULES, 'utf8')) => (VERSION_LINE.exec(src) || [])[2];
// The version main will carry once the notes waiting in docs/changes are folded: the highest of the current number and
// every number a note claims (the one merged last keeps the highest version; project instructions, Dec 2026).
const pendingVersion = (current = rulesVersion(), dir = DIR) => maxVersion([current, ...noteFiles(dir).map(f => parse(f).version)]);

// A number is handed out once and only upwards (audit, "Version numbers are picked by hand"): a pull request's claim has to be above every
// number main holds or is about to fold. The reach stops a typo such as 0.1600: the highest number always wins, so main could never
// come back down from it. 1.0, 2.0 and the numbers after them are in reach from 0.x and 1.x.
const REACH = 20;
const claimProblem = (version, main) => {
  if (cmp(version, main) <= 0) return `v${version} is ${cmp(version, main) ? `behind main, which is at v${main}` : 'the number main has already'}`;
  const [a, b] = version.split('.').map(Number), [c, d] = main.split('.').map(Number);
  return (a === c && b - d <= REACH) || (a === c + 1 && b <= REACH) ? null : `v${version} is too far above main, which is at v${main} (a typo?)`;
};
const nextVersion = list => { const [a, b] = maxVersion(list).split('.').map(Number); return `${a}.${b + 1}`; };

const git = (args, opts = {}) => cp.execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', opts.quiet ? 'ignore' : 'inherit'], maxBuffer: 64 << 20 });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = t => { const d = new Date(t * 1000); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()} ${d.getUTCFullYear()}`; };
// When and by which PR a note reached main: the oldest first-parent commit that added it. Missing history just means no line.
const mergeInfo = file => {
  let out = '';
  try { out = git(['log', '--first-parent', '--diff-filter=A', '--format=%ct%x09%s', '--', rel(file)], { quiet: true }).trim(); } catch (e) { out = ''; }
  const last = out.split('\n').filter(Boolean).pop();
  if (!last) return { time: Infinity, pr: null };
  const [t, subject] = last.split('\t');
  const m = /Merge pull request #(\d+)/.exec(subject) || /\(#(\d+)\)\s*$/.exec(subject);
  return { time: +t, pr: m ? m[1] : null };
};

const fold = () => {
  const notes = noteFiles().map(parse);
  const bad = notes.flatMap(n => n.errors);
  if (bad.length) { bad.forEach(b => console.log('FAIL ' + b)); process.exit(1); }
  const before = rulesVersion();
  if (!notes.length) return { count: 0, before, after: before, summary: '' };
  notes.forEach(n => Object.assign(n, mergeInfo(n.file)));
  const stamp = n => (isFinite(n.time) ? `_Merged ${day(n.time)}${n.pr ? `, PR #${n.pr}` : ''}._` : '');
  const withStamp = n => { const [head, ...rest] = n.body.split('\n'); const s = stamp(n); return [head, ...(s ? ['', s] : []), ...rest].join('\n').trim(); };
  // Changelog: newest first, so the latest merge goes on top, under the file's opening paragraph.
  const logs = notes.filter(n => !n.art).sort((a, b) => b.time - a.time || a.name.localeCompare(b.name));
  if (logs.length) {
    const text = fs.readFileSync(CHANGELOG, 'utf8'), at = text.search(/^## /m);
    const head = at < 0 ? text.trimEnd() + '\n\n' : text.slice(0, at), tail = at < 0 ? '' : text.slice(at);
    fs.writeFileSync(CHANGELOG, head + logs.map(withStamp).join('\n\n') + '\n\n' + tail);
  }
  // Art log: oldest first, appended at the end like every entry before it.
  const arts = notes.filter(n => n.art).sort((a, b) => a.time - b.time || a.name.localeCompare(b.name));
  if (arts.length) fs.writeFileSync(ARTLOG, fs.readFileSync(ARTLOG, 'utf8').trimEnd() + '\n\n' + arts.map(withStamp).join('\n\n') + '\n');
  const after = pendingVersion(before);
  if (after !== before) fs.writeFileSync(RULES, fs.readFileSync(RULES, 'utf8').replace(VERSION_LINE, `$1${after}$3`));
  notes.forEach(n => fs.unlinkSync(n.file));
  const prs = [...new Set(notes.map(n => n.pr).filter(Boolean))].map(p => '#' + p).join(', ');
  const summary = `fold ${notes.length} change note${notes.length === 1 ? '' : 's'}${prs ? ' (' + prs + ')' : ''}` + (after !== before ? `, rules v${before} -> v${after}` : `, rules stay v${after}`);
  return { count: notes.length, before, after, summary };
};

// The after-merge guard (audit F10, Q-347 item 8 B): the commit the workflow pushes to main starts no Tests run, so before the push
// the folded tree is held against HEAD (main as merged). The fold may only add entries to the changelog and the art log, change the
// one version number in rules.js and delete the notes. Anything else means the fold wrote a bad line, and the push is called off.
const show = (f, ref = 'HEAD') => { try { return git(['show', ref + ':' + f], { quiet: true }); } catch (e) { return null; } };
// Every note a commit holds, read by the same rules as a note on disk (the fold has deleted the files by now); null when git cannot list them.
const notesAt = (ref = 'HEAD') => {
  try {
    return git(['ls-tree', '-z', '--name-only', ref, rel(DIR) + '/'], { quiet: true }).split('\0')
      .filter(f => f.endsWith('.md') && path.posix.basename(f) !== 'README.md').map(f => parse(f, show(f, ref) || ''));
  } catch (e) { return null; }
};
// The highest number a commit of main holds or is about to fold; null when git cannot read it.
const versionAt = ref => { const src = show(rel(RULES), ref); return src === null ? null : maxVersion([rulesVersion(src), ...(notesAt(ref) || []).map(n => n.version)]); };
const text = n => n.body === undefined ? '' : n.body;
const headingOf = n => text(n).split('\n')[0];
const versionLines = text => text.replace(/\r\n/g, '\n').split('\n').filter(l => NOTE_VERSION.test(l)).length;
const foldedCheck = want => {
  const problems = [];
  noteFiles().forEach(f => problems.push(`${rel(f)} is still there: the fold deletes every note it folds`));
  const held = notesAt();
  const was = show(rel(RULES)), now = fs.readFileSync(RULES, 'utf8'), v = rulesVersion(now), old = was === null ? null : rulesVersion(was);
  if (!/^\d+\.\d+$/.test(v || '')) problems.push(`src/v21/rules.js: V.RULES_VERSION reads "${v}", not a version like 0.117`);
  else {
    if (want && v !== want) problems.push(`src/v21/rules.js: V.RULES_VERSION is ${v} but the fold said ${want}`);
    if (old && cmp(v, old) < 0) problems.push(`src/v21/rules.js: V.RULES_VERSION went down, from ${old} to ${v}`);
    // The version is the highest of main's number and every number a folded note claimed: no more, no less.
    const due = held && old ? maxVersion([old, ...held.map(n => n.version)]) : null;
    if (due && v !== due && cmp(v, old) >= 0) problems.push(`src/v21/rules.js: V.RULES_VERSION is ${v} but main held ${old} and the folded notes claim up to ${due}`);
  }
  try { new (require('vm').Script)(now, { filename: rel(RULES) }); } catch (e) { problems.push('src/v21/rules.js no longer parses: ' + e.message); }
  if (was !== null) {
    const a = was.split('\n'), b = now.split('\n');
    const changed = a.length !== b.length ? ['the line count'] : a.map((l, i) => (l === b[i] ? null : i)).filter(i => i !== null);
    if (changed.some(i => typeof i !== 'number' || !VERSION_LINE.test(a[i]) || a[i].replace(VERSION_LINE, '$1$3') !== b[i].replace(VERSION_LINE, '$1$3')))
      problems.push('src/v21/rules.js changed somewhere other than the number in V.RULES_VERSION');
  }
  // The changelog keeps its opening paragraph and every old entry, in place; new entries sit between the two.
  const logWas = show(rel(CHANGELOG)), logNow = fs.readFileSync(CHANGELOG, 'utf8');
  if (logWas !== null) {
    const at = logWas.search(/^## /m), head = at < 0 ? logWas.trimEnd() : logWas.slice(0, at), tail = at < 0 ? '' : logWas.slice(at);
    if (!logNow.startsWith(head)) problems.push('docs/CHANGELOG.md lost or changed its opening paragraph');
    if (!logNow.endsWith(tail)) problems.push('docs/CHANGELOG.md lost or changed an entry that was already there');
    const added = logNow.slice(head.length, logNow.length - tail.length).trim();
    if (added && !/^## \S/.test(added)) problems.push('docs/CHANGELOG.md: the folded text does not start with a "## " heading');
    // A note gives up its first line and nothing else, so the folded text holds one "Version:" line fewer than each note did. An
    // entry may show such a line in its own text (a note about notes), and that never stops the fold.
    const logs = held ? held.filter(n => !n.art) : null;
    if (logs && versionLines(added) > logs.reduce((n, t) => n + versionLines(text(t)), 0)) problems.push('docs/CHANGELOG.md: a note\'s "Version:" line was folded into the changelog');
    // Every folded note's entry arrived: its heading is a line of the new text.
    const lines = added.split('\n');
    (logs || []).filter(n => !lines.includes(headingOf(n))).forEach(n => problems.push(`docs/CHANGELOG.md: the entry of ${n.name} did not arrive ("${headingOf(n)}")`));
  }
  // The art log only grows at its end, and every folded art note's entry is in what was added.
  const artWas = show(rel(ARTLOG)), artNow = fs.readFileSync(ARTLOG, 'utf8');
  if (artWas !== null) {
    if (!artNow.startsWith(artWas.trimEnd())) problems.push('docs/ART-STYLE.md lost or changed text that was already there');
    else { const lines = artNow.slice(artWas.trimEnd().length).split('\n');
      (held || []).filter(n => n.art && !lines.includes(headingOf(n))).forEach(n => problems.push(`docs/ART-STYLE.md: the entry of ${n.name} did not arrive ("${headingOf(n)}")`)); }
  }
  return problems;
};

// The PR guard: what a PR may not touch, so it never collides with the next one. Each problem says how to fix it.
const prCheck = base => {
  const problems = [], status = git(['diff', '--name-status', base, 'HEAD']).trim().split('\n').filter(Boolean).map(l => l.split('\t'));
  const touched = new Set(status.map(s => s[s.length - 1]));
  const notes = status.filter(s => s[0] !== 'D' && /^docs\/changes\/[^/]+\.md$/.test(s[s.length - 1]) && !/README\.md$/.test(s[s.length - 1]));
  if (!notes.some(s => !s[s.length - 1].endsWith('.art.md'))) problems.push('No change note: add docs/changes/<branch>.md ("Version: none" or the version this PR claims, then a "## " heading and what changed). See docs/changes/README.md.');
  if (touched.has('docs/CHANGELOG.md') && /^\+## /m.test(git(['diff', base, 'HEAD', '--', 'docs/CHANGELOG.md'])))
    problems.push('docs/CHANGELOG.md gains a new "## " entry: move it into docs/changes/<branch>.md; it is folded in after the merge.');
  if (touched.has('src/v21/rules.js')) {
    const d = git(['diff', '-U0', base, 'HEAD', '--', 'src/v21/rules.js']);
    const was = (/^-.*V\.RULES_VERSION\s*=\s*'([^']*)'/m.exec(d) || [])[1], now = (/^\+.*V\.RULES_VERSION\s*=\s*'([^']*)'/m.exec(d) || [])[1];
    if (was !== now) problems.push(`V.RULES_VERSION changes${was ? ' from ' + was : ''}${now ? ' to ' + now : ''}: put it back and claim the version in the note's Version line; it is set after the merge.`);
  }
  if (touched.has('docs/ART-STYLE.md')) {
    const n = git(['show', `${base}:docs/ART-STYLE.md`], { quiet: true }).replace(/\n+$/, '').split('\n').length;
    const appended = git(['diff', '-U0', base, 'HEAD', '--', 'docs/ART-STYLE.md']).split('\n').some(l => {
      const m = /^@@ -(\d+)(?:,(\d+))? \+\d+(?:,(\d+))? @@/.exec(l); if (!m) return false;
      const a = +m[1], b = m[2] === undefined ? 1 : +m[2], added = m[3] === undefined ? 1 : +m[3];
      return added > 0 && (b === 0 ? a : a + b - 1) >= n;
    });
    if (appended) problems.push('docs/ART-STYLE.md gains lines at its end: put the art log entry in docs/changes/<branch>.art.md; it is appended after the merge.');
  }
  SHEETS.filter(f => touched.has(f)).forEach(f => problems.push(`${f} is redrawn on main after each merge: drop it from this PR (git checkout origin/main -- ${f}). For a preview use --sheet <file> outside docs/.`));
  // The numbers this pull request claims, against main as it stands now (the notes waiting to be folded count as main's). A note it only
  // corrects is main's already and claims nothing.
  const main = versionAt(base), claims = notes.filter(s => s[0] !== 'M').map(s => parse(path.join(ROOT, s[s.length - 1]))).filter(n => !n.art && n.version);
  if (main) claims.forEach(n => { const p = claimProblem(n.version, main);
    if (p) problems.push(`${n.name}: ${p}. Take a free number above it (the Rules Doc's Next line names the claims in flight) and change the note, its heading and every place git grep finds the old one.`); });
  claims.forEach((n, i) => { if (claims.findIndex(o => o.version === n.version) < i) problems.push(`${n.name}: v${n.version} is claimed by another note in this pull request.`); });
  check().forEach(e => problems.push(e));
  return problems;
};

module.exports = { parse, check, claimProblem, nextVersion, versionAt, pendingVersion, rulesVersion, noteFiles, maxVersion, cmp, fold, foldedCheck, prCheck, DIR };

if (require.main === module) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === 'check') {
    const errors = check().concat(require('./comments.js').check()); // comments carry no history (docs/code-history/README.md)
    errors.forEach(e => console.log('FAIL ' + e));
    console.log(errors.length ? `${errors.length} problem(s) in docs/changes or src/v21 comments` : `docs/changes: ${noteFiles().length} change note(s) well formed; src/v21 comments carry no history`);
    process.exit(errors.length ? 1 : 0);
  } else if (cmd === 'pr') {
    if (!arg) { console.log('Usage: node tools/changes.js pr BASE   (BASE = the commit the PR merges into, e.g. origin/main or HEAD^1)'); process.exit(2); }
    const problems = prCheck(arg);
    problems.forEach(p => console.log('FAIL ' + p));
    console.log(problems.length ? `${problems.length} problem(s): this PR would collide with the next one (docs/changes/README.md)` : 'Merge-friendly: a change note, a free version number or none, no changelog or version edits, no contact sheets');
    process.exit(problems.length ? 1 : 0);
  } else if (cmd === 'fold') {
    const r = fold();
    console.log(r.count ? r.summary : 'No change notes to fold; rules stay v' + r.after);
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `summary=${r.summary}\nversion=${r.after}\n`);
  } else if (cmd === 'folded') {
    const problems = foldedCheck(arg);
    problems.forEach(p => console.log('FAIL ' + p));
    console.log(problems.length ? `${problems.length} problem(s): the folded tree is not what the fold should write, so it is not pushed` : 'Folded tree: nothing lost, rules.js changed only its version (v' + rulesVersion() + ')');
    process.exit(problems.length ? 1 : 0);
  } else if (cmd === 'version') {
    console.log(pendingVersion());
  } else {
    console.log('Usage: node tools/changes.js check | pr BASE | fold | folded [VERSION] | version');
    process.exit(2);
  }
}
