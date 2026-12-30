// The code that rewrites main after every merge, and the alert when main turns red (audit F10, Q-347 item 8 B). Run: node tests/changes.js
// tools/changes.js fold runs on main with nobody watching, and its commit starts no Tests run, so its rules are checked here on a
// small made-up repository in the temp folder: the fold, the guard on the folded tree (folded), the pull request guard (pr),
// tools/main-alert.js and tools/claims.js against stand-ins for gh. Nothing here touches this repository or GitHub.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { root, check, done } = require('./lib21.js');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'merchant-changes-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true })); // also when a step below throws
const put = (f, text) => { const p = path.join(tmp, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
const get = f => fs.readFileSync(path.join(tmp, f), 'utf8');
// git takes its repository from GIT_DIR and its like when they are set (git sets them for a hook), and would then commit the
// made-up files to the real repository. So no GIT_ variable from outside reaches git or the tools; one is set here to prove it.
process.env.GIT_DIR = path.join(tmp, 'elsewhere');
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/.test(k)));
const WHO = { GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com', GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_SYSTEM: os.devNull };
const git = (args, when) => cp.execFileSync('git', args, { cwd: tmp, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...ENV, ...WHO, ...(when ? { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when } : {}) } });
const commit = (subject, when) => { git(['add', '-A']); git(['commit', '-q', '-m', subject], when); };
// Runs a tool in the made-up repository; returns its exit code and what it printed.
const tool = (file, args, env = {}) => {
  const r = cp.spawnSync(process.execPath, [path.join(tmp, 'tools', file), ...args], { cwd: tmp, encoding: 'utf8', env: { ...ENV, ...WHO, GITHUB_OUTPUT: '', ...env } });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
};

// ---------- a small repository: the two tools, a changelog with two old entries, an art log, a rules file at v0.99 ----------
['changes.js', 'comments.js', 'main-alert.js', 'claims.js', 'pr-status.js'].forEach(f => put('tools/' + f, fs.readFileSync(path.join(root, 'tools', f), 'utf8')));
const INTRO = '# Changelog\n\nThe opening paragraph.\n\n', OLD = '## v0.99 An old entry\n\nOld text.\n\n## v0.98 An older entry\n\nOlder text.\n';
const RULES = "// rules\n(function () {\n  const V = {};\n  V.RULES_VERSION = '0.99'; // set on main after each merge\n  V.STEP = 0.8;\n})();\n";
const ART = '# Art log\n\nThe guide.\n\n## An old art entry\n\nOld art text.\n';
put('docs/CHANGELOG.md', INTRO + OLD);
put('docs/ART-LOG.md', ART);
put('docs/changes/README.md', '# Change notes\n');
put('src/v21/rules.js', RULES);
git(['init', '-q', '-b', 'main']);
commit('Start', '2026-11-30T12:00:00Z');
put('docs/changes/claude-a.md', 'Version: 0.100\n\n## v0.100 The first change\n\nFirst text.\n');
commit('Merge pull request #7 from someone/claude-a', '2026-12-01T12:00:00Z');
put('docs/changes/claude-b.md', 'Version: none\n\n## The second change (no version)\n\nSecond text.\n');
put('docs/changes/claude-b.art.md', '## A new art entry\n\nNew art text.\n');
commit('The second change (#8)', '2026-12-02T12:00:00Z');
check('setup: git works in the made-up repository, whatever GIT_DIR says outside', fs.existsSync(path.join(tmp, '.git')) && !fs.existsSync(path.join(tmp, 'elsewhere'))
  && fs.realpathSync(git(['rev-parse', '--show-toplevel']).trim()) === fs.realpathSync(tmp));

// ---------- the fold ----------
check('version: the waiting notes claim v0.100, which is after v0.99 by parts', tool('changes.js', ['version']).out.trim() === '0.100');
const outFile = path.join(tmp, 'gh-output.txt'); fs.writeFileSync(outFile, '');
const f1 = tool('changes.js', ['fold'], { GITHUB_OUTPUT: outFile });
check('fold: exits 0 and names the notes, the pull requests and the version step', f1.code === 0 && /fold 3 change notes \(#7, #8\), rules v0\.99 -> v0\.100/.test(f1.out), f1);
check('fold: hands the summary and the version to the workflow', /^summary=fold 3 change notes/m.test(fs.readFileSync(outFile, 'utf8')) && /^version=0\.100$/m.test(fs.readFileSync(outFile, 'utf8')));
check('fold: rules.js changes only the number in V.RULES_VERSION', get('src/v21/rules.js') === RULES.replace("'0.99'", "'0.100'"));
const log = get('docs/CHANGELOG.md');
check('fold: the changelog keeps its opening paragraph and every old entry', log.startsWith(INTRO) && log.endsWith(OLD));
check('fold: the newest merge sits on top, each entry with its merge date and pull request',
  log.startsWith(INTRO + '## The second change (no version)\n\n_Merged Dec 2 2026, PR #8._\n\nSecond text.\n\n## v0.100 The first change\n\n_Merged Dec 1 2026, PR #7._\n\nFirst text.\n\n## v0.99 An old entry'), log.slice(0, 400));
check('fold: no "Version:" line reaches the changelog', !/^Version:/m.test(log));
check('fold: the art entry is appended to the art log', get('docs/ART-LOG.md') === ART.trimEnd() + '\n\n## A new art entry\n\n_Merged Dec 2 2026, PR #8._\n\nNew art text.\n');
check('fold: every note is deleted and the guide stays', fs.readdirSync(path.join(tmp, 'docs', 'changes')).join() === 'README.md');

// ---------- the guard on the folded tree ----------
const folded = v => tool('changes.js', ['folded'].concat(v ? [v] : []));
check('folded: a clean fold passes', folded('0.100').code === 0, folded('0.100'));
check('folded: fails when the version is not the one the fold said', folded('0.101').code === 1 && /fold said 0\.101/.test(folded('0.101').out));
const tryBad = (name, file, change, want) => {
  const keep = get(file); put(file, change(keep));
  const r = folded('0.100'); put(file, keep);
  check('folded: fails when ' + name, r.code === 1 && want.test(r.out), r);
};
tryBad('another line of rules.js changed', 'src/v21/rules.js', t => t.replace('V.STEP = 0.8', 'V.STEP = 0.9'), /somewhere other than the number/);
tryBad('rules.js gained lines at its end', 'src/v21/rules.js', t => t + '\nvar EXTRA = 1;\n', /somewhere other than the number/);
tryBad('the version line changed beside its number', 'src/v21/rules.js', t => t.replace('// set on main after each merge', '// set by hand'), /somewhere other than the number/);
tryBad('rules.js no longer parses', 'src/v21/rules.js', t => t.replace('})();', '}();'), /no longer parses/);
tryBad('the version went down', 'src/v21/rules.js', t => t.replace("'0.100'", "'0.98'"), /went down, from 0\.99 to 0\.98/);
tryBad('the version is not a version', 'src/v21/rules.js', t => t.replace("'0.100'", "'0.1x'"), /not a version like/);
tryBad('an old changelog entry is gone', 'docs/CHANGELOG.md', t => t.replace('Older text.\n', ''), /lost or changed an entry/);
tryBad('the changelog lost its opening paragraph', 'docs/CHANGELOG.md', t => t.replace('The opening paragraph.', ''), /opening paragraph/);
tryBad('the folded text opens with something other than a heading', 'docs/CHANGELOG.md', t => t.replace(INTRO, INTRO + 'A stray line.\n\n'), /does not start with a "## " heading/);
tryBad('a Version line was folded in', 'docs/CHANGELOG.md', t => t.replace('\n\n## v0.100 The first change', '\n\nVersion: 0.100\n\n## v0.100 The first change'), /"Version:" line/);
{ const keep = get('docs/CHANGELOG.md'); put('docs/CHANGELOG.md', keep.replace('Second text.', 'Second text.\n\nVersion: none is what a pull request with no bump writes.'));
  check('folded: an entry that only talks about a Version line still passes', folded('0.100').code === 0, folded('0.100')); put('docs/CHANGELOG.md', keep); }
tryBad('the art log lost old text', 'docs/ART-LOG.md', t => t.replace('The guide.', ''), /ART-LOG\.md lost or changed/);
tryBad('a note\'s entry never reached the changelog', 'docs/CHANGELOG.md', t => t.replace('## v0.100 The first change\n\n_Merged Dec 1 2026, PR #7._\n\nFirst text.\n\n', ''), /the entry of claude-a\.md did not arrive/);
tryBad('an art note\'s entry never reached the art log', 'docs/ART-LOG.md', () => ART, /ART-LOG\.md: the entry of claude-b\.art\.md did not arrive/);
{ const keep = get('src/v21/rules.js');
  put('src/v21/rules.js', RULES); let r = folded('0.99');
  check('folded: fails when the version was not raised though a note claimed it, even when the fold says the same', r.code === 1 && /main held 0\.99 and the folded notes claim up to 0\.100/.test(r.out), r);
  put('src/v21/rules.js', RULES.replace("'0.99'", "'0.200'")); r = folded('0.200');
  check('folded: fails when the version was raised past what the notes claim', r.code === 1 && /is 0\.200 but main held 0\.99 and the folded notes claim up to 0\.100/.test(r.out), r);
  put('src/v21/rules.js', keep); }
put('docs/changes/claude-left.md', 'Version: none\n\n## Left behind\n\nText.\n');
check('folded: fails when a note is still there', folded('0.100').code === 1 && /claude-left\.md is still there/.test(folded('0.100').out));
fs.unlinkSync(path.join(tmp, 'docs', 'changes', 'claude-left.md'));
check('folded: the clean fold still passes after the bad cases are undone', folded('0.100').code === 0);
commit('After merge: fold 3 change notes', '2026-12-02T12:05:00Z');
const f2 = tool('changes.js', ['fold']);
check('fold: with no notes it changes nothing', f2.code === 0 && /No change notes to fold; rules stay v0\.100/.test(f2.out) && git(['status', '--porcelain']).trim() === '');
check('folded: an empty fold passes', folded('0.100').code === 0);
// Notes about notes: an entry may show a "Version:" line of its own, in front of a heading or as its last line above the next entry.
put('docs/changes/claude-e.md', 'Version: none\n\n## How to write a note\n\nA note opens like this:\n\nVersion: 0.117\n\n## v0.117 The heading\n\nThen the text.\n');
put('docs/changes/claude-f.md', 'Version: none\n\n## A pull request with no bump\n\nIts note opens with this line:\n\nVersion: none\n');
put('docs/changes/claude-e.art.md', '## Art for the guide\n\nVersion: 0.117\n\nVersion: none\n'); // an art note has no first line to give up
commit('Merge pull request #9 from someone/claude-e', '2026-12-02T13:00:00Z');
const f3 = tool('changes.js', ['fold']);
check('fold: notes that show a "Version:" line in their text fold whole', f3.code === 0 && get('docs/CHANGELOG.md').includes('A note opens like this:\n\nVersion: 0.117\n\n## v0.117 The heading\n\nThen the text.\n\n## A pull request with no bump\n\n_Merged Dec 2 2026, PR #9._\n\nIts note opens with this line:\n\nVersion: none\n\n## The second change'), f3);
check('folded: such a fold passes, so a note about notes never stops the fold', folded('0.100').code === 0, folded('0.100'));
tryBad('a note\'s own Version line is folded in beside the ones its text shows', 'docs/CHANGELOG.md', t => t.replace('## A pull request with no bump', 'Version: none\n\n## A pull request with no bump'), /"Version:" line/);
git(['reset', '-q', '--hard', 'HEAD^1']);

// ---------- the pull request guard ----------
const pr = () => tool('changes.js', ['pr', 'HEAD^1']);
put('docs/changes/claude-c.md', 'Version: 0.101\n\n## v0.101 A good change\n\nText.\n');
put('src/v21/rules.js', get('src/v21/rules.js').replace('V.STEP = 0.8', 'V.STEP = 0.7'));
commit('A good pull request', '2026-12-03T12:00:00Z');
check('pr: a note and a rules change, with the version left alone, passes', pr().code === 0, pr());
git(['reset', '-q', '--hard', 'HEAD^1']);
put('src/v21/rules.js', get('src/v21/rules.js').replace("'0.100'", "'0.101'"));
put('docs/CHANGELOG.md', get('docs/CHANGELOG.md').replace('## v0.99', '## v0.101 Written by hand\n\nText.\n\n## v0.99'));
put('docs/ART-LOG.md', get('docs/ART-LOG.md') + '\n## Appended by hand\n\nText.\n');
put('docs/art-sheet.png', 'a contact sheet');
commit('A pull request that writes the shared lines', '2026-12-03T12:00:00Z');
const bad = pr();
check('pr: no note, a changelog entry, the version, an appended art entry and a contact sheet each fail with the fix', bad.code === 1 && /No change note/.test(bad.out) && /CHANGELOG\.md gains a new/.test(bad.out)
  && /V\.RULES_VERSION changes from 0\.100 to 0\.101/.test(bad.out) && /ART-LOG\.md gains a new/.test(bad.out) && /art-sheet\.png is redrawn on main/.test(bad.out) && /5 problem\(s\)/.test(bad.out), bad);
git(['reset', '-q', '--hard', 'HEAD^1']);
put('docs/changes/claude-d.md', 'Version: 0.101\n\n## A heading that does not name the version\n\nText.\n');
commit('A pull request whose note is malformed', '2026-12-03T12:00:00Z');
check('pr: a note that claims a version its heading does not name fails', pr().code === 1 && /claims 0\.101 but its heading does not name v0\.101/.test(pr().out));
git(['reset', '-q', '--hard', 'HEAD^1']);

// ---------- the version numbers ----------
// Main is at v0.100 here. A pull request may claim any number above it, within reach, that no waiting note holds.
const claim = (v, file = 'claude-n.md') => { put('docs/changes/' + file, `Version: ${v}\n\n## v${v} A change\n\nText.\n`); commit('A pull request that claims ' + v, '2026-12-03T12:00:00Z');
  const r = pr(); git(['reset', '-q', '--hard', 'HEAD^1']); return r; };
check('pr: the next number and a number with a gap before it both pass', claim('0.101').code === 0 && claim('0.107').code === 0, claim('0.101'));
check('pr: the number main has already is refused', claim('0.100').code === 1 && /v0\.100 is the number main has already/.test(claim('0.100').out), claim('0.100'));
check('pr: a number behind main is refused, by parts (0.99 is behind 0.100)', claim('0.99').code === 1 && /v0\.99 is behind main, which is at v0\.100/.test(claim('0.99').out), claim('0.99'));
check('pr: a typo far above main is refused (0.1010), and 1.0 is in reach', claim('0.1010').code === 1 && /too far above main/.test(claim('0.1010').out) && claim('1.0').code === 0, claim('0.1010'));
put('docs/changes/claude-w.md', 'Version: 0.105\n\n## v0.105 Merged a moment ago\n\nText.\n'); commit('Merge pull request #10 from someone/claude-w', '2026-12-03T11:00:00Z');
check('pr: a note on main that waits to be folded counts as main\'s number', claim('0.105').code === 1 && claim('0.104').code === 1 && /behind main, which is at v0\.105/.test(claim('0.104').out) && claim('0.106').code === 0, claim('0.104'));
put('docs/changes/claude-w.md', 'Version: 0.105\n\n## v0.105 Merged a moment ago\n\nText, put right.\n'); put('docs/changes/claude-fix.md', 'Version: none\n\n## A repair\n\nText.\n'); commit('A pull request that corrects a waiting note', '2026-12-03T12:00:00Z');
check('pr: correcting a note that waits on main is not a claim to its number', pr().code === 0, pr());
git(['reset', '-q', '--hard', 'HEAD^1']);
put('docs/changes/claude-x.md', 'Version: 0.106\n\n## v0.106 One\n\nText.\n'); put('docs/changes/claude-y.md', 'Version: 0.106\n\n## v0.106 Two\n\nText.\n'); commit('Two notes, one number', '2026-12-03T12:00:00Z');
check('pr: one number in two notes of the same pull request is refused', pr().code === 1 && /claimed by another note in this pull request/.test(pr().out), pr());
git(['reset', '-q', '--hard', 'HEAD^1']);
// tools/claims.js: the open pull requests, from a stand-in for gh that answers from a small table and records what is posted.
const PRS = { 20: ['0.106'], 21: ['0.107'], 22: ['0.107'], 23: ['0.104'], 24: [null], 25: ['0.103'], 26: [undefined], 27: ['0.1080'], 28: ['0.105', 'modified'] };
put('bin-claims/gh', `#!${process.execPath}
const fs = require('fs'), a = process.argv.slice(3), url = a.find(x => /^repos/.test(x)), PRS = ${JSON.stringify(PRS, (k, v) => (v === undefined ? 'no note' : v))};
fs.appendFileSync(process.env.STUB_CALLS, JSON.stringify(a) + '\\n');
if (process.env.STUB_FAIL) { console.error('HTTP 403: Resource not accessible by integration'); process.exit(1); }
let m;
if (a[0] === '-X') { if (process.env.STUB_NO_POST) { console.error('HTTP 403: no'); process.exit(1); } console.log('{}'); }
else if (process.env.STUB_LOST && new RegExp('claude-' + process.env.STUB_LOST + '[.]md').test(url)) { console.error('gh: Server Error (HTTP 502)'); process.exit(1); }
else if (/pulls\\?/.test(url)) console.log(JSON.stringify(Object.keys(PRS).reverse().map(n => ({ number: +n, head: { sha: 'sha' + n } }))));
else if ((m = /pulls\\/(\\d+)\\/files\\?per_page=100&page=(\\d+)/.exec(url))) {
  const [v, status] = PRS[m[1]], note = { filename: 'docs/changes/claude-' + m[1] + '.md', status: status || 'added' };
  const art = { filename: 'docs/changes/claude-' + m[1] + '.art.md', status: 'added' }, gone = { filename: 'docs/changes/claude-gone.md', status: 'removed' };
  if (m[1] === '21') console.log(JSON.stringify(m[2] === '1' ? Array(100).fill({ filename: 'art/x.png', status: 'added' }) : [note])); // the note is on the second page
  else console.log(JSON.stringify(v === 'no note' ? [gone] : [note, art, gone]));
} else if ((m = /contents\\/docs\\/changes\\/.*\\?ref=sha(\\d+)$/.exec(url))) {
  const v = PRS[m[1]][0]; console.log(JSON.stringify({ content: Buffer.from('Version: ' + (v || 'none') + '\\n\\n## ' + (v ? 'v' + v : 'A') + ' change\\n\\nText.\\n').toString('base64') }));
} else { console.error('HTTP 404: ' + url); process.exit(1); }
`);
fs.chmodSync(path.join(tmp, 'bin-claims', 'gh'), 0o755);
const claims = (ref, env = {}) => {
  const log = path.join(tmp, 'claims-calls.txt'); fs.writeFileSync(log, '');
  const r = tool('claims.js', ref ? [ref] : [], { PATH: path.join(tmp, 'bin-claims') + path.delimiter + process.env.PATH, STUB_CALLS: log, GITHUB_REPOSITORY: 'someone/game', ...env });
  const posts = fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(c => c[0] === '-X');
  return { ...r, posts, on: Object.fromEntries(posts.map(c => [c[2].split('/').pop(), c.filter(x => /^(state|description)=/.test(x)).join(' ')])) };
};
const cl = claims('HEAD');
check('claims: one line on every open pull request that claims a number, none on the others', cl.code === 0 && Object.keys(cl.on).sort().join() === 'sha20,sha21,sha22,sha23,sha25,sha27' && cl.posts.every(c => c.includes('context=version number')), cl);
check('claims: a free number gets a tick, and one with a lower number still open says which to merge first', /^state=success description=v0\.106 is free and above main's v0\.105/.test(cl.on.sha20) && /^state=success description=v0\.107 is free\. Merge #20 \(v0\.106\) first/.test(cl.on.sha21), cl.on);
check('claims: a number taken twice stops the pull request opened second and names a free one', /^state=failure description=v0\.107 is also claimed by #21, opened first: take v0\.108/.test(cl.on.sha22), cl.on);
check('claims: a number main has passed is a cross, and so is a typo far above it', /^state=failure description=v0\.104 is behind main, which is at v0\.105: take v0\.109/.test(cl.on.sha23) && /^state=failure description=v0\.1080 is too far above main/.test(cl.on.sha27), cl.on);
check('claims: two pull requests behind at once are sent to two numbers', /take v0\.110/.test(cl.on.sha25) && /take v0\.111/.test(cl.on.sha27), cl.on);
const lost = claims('HEAD', { STUB_LOST: '22' });
check('claims: one pull request that cannot be read leaves the others their lines, and the run says which one', lost.code === 0 && Object.keys(lost.on).sort().join() === 'sha20,sha21,sha23,sha25,sha27' && /::warning::claims: #22 could not be read: .*502/.test(lost.out), lost);
const { judge } = require('../tools/claims.js');
check('claims: the pull request to merge first is one with a tick, whatever order GitHub lists them in', /Merge #310 \(v0\.168\) first/.test(judge('0.167', [{ number: 312, version: '0.169' }, { number: 311, version: '0.168' }, { number: 310, version: '0.168' }]).find(c => c.number === 312).text));
check('claims: every line fits GitHub\'s 140 characters and holds no long dash', cl.posts.every(c => { const d = c.find(x => /^description=/.test(x)).slice(12); return d.length <= 140 && !/[\u2013\u2014]/.test(d); }));
check('claims: when GitHub refuses, it warns and leaves the run\'s result alone', [claims('HEAD', { STUB_FAIL: '1' }), claims('HEAD', { STUB_NO_POST: '1' }), claims(''), claims('no-such-ref')].every(r => r.code === 0 && /::warning::claims: /.test(r.out)), claims('HEAD', { STUB_NO_POST: '1' }));
git(['reset', '-q', '--hard', 'HEAD^1']);

// ---------- the alert when main turns red ----------
// A stand-in for gh: it records each call and answers the list of open issues from STUB_OPEN and an issue's comments from STUB_SAID.
const bin = path.join(tmp, 'bin'), calls = path.join(tmp, 'gh-calls.txt');
put('bin/gh', `#!${process.execPath}
const fs = require('fs'), a = process.argv.slice(2);
fs.appendFileSync(process.env.STUB_CALLS, JSON.stringify(a) + '\\n');
if (process.env.STUB_FAIL) { console.error('HTTP 403: Resource not accessible by integration'); process.exit(1); }
if (a.includes('assignees[]=' + (process.env.STUB_NO_ASSIGN || '-'))) { console.error('HTTP 422: Validation Failed'); process.exit(1); }
if (process.env.STUB_LABEL_THERE && a.some(x => /\\/labels$/.test(x))) { console.error('HTTP 422: Validation Failed (already_exists)'); process.exit(1); }
if (a.includes('-X')) console.log(JSON.stringify({ number: 12 }));
else if (a.some(x => /\\/comments\\?/.test(x))) console.log(process.env.STUB_SAID || '[]');
else console.log(process.env.STUB_OPEN || '[]');
`);
fs.chmodSync(path.join(bin, 'gh'), 0o755);
const RUN = n => 'https://github.com/someone/game/actions/runs/' + n;
const alert = (state, kind, env = {}, run = 500) => {
  fs.writeFileSync(calls, '');
  const r = tool('main-alert.js', [state, kind, RUN(run)], { PATH: bin + path.delimiter + process.env.PATH, STUB_CALLS: calls, GITHUB_REPOSITORY: 'someone/game', GITHUB_REPOSITORY_OWNER: 'someone', GITHUB_SHA: 'abcdef0123456789', ...env });
  return { ...r, calls: fs.readFileSync(calls, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) };
};
const flat = r => r.calls.map(c => c.join(' ')).join('\n');
let a = alert('red', 'tests');
check('alert: a red Tests run with no open issue opens one, labelled and assigned to the owner', a.code === 0 && /opened #12/.test(a.out) && a.calls.length === 3
  && a.calls[0].join(' ') === 'api repos/someone/game/issues?state=open&labels=main-red&per_page=20' && /POST repos\/someone\/game\/labels/.test(flat(a))
  && /POST repos\/someone\/game\/issues -f title=Main is red: the Tests run did not pass/.test(flat(a)) && a.calls[2].includes('labels[]=main-red') && a.calls[2].includes('assignees[]=someone'), a);
check('alert: the issue names the commit and the run, in plain words with no long dash', a.calls[2].some(x => /^body=The Tests run on main did not pass at commit abcdef0 /.test(x) && x.includes('Run: ' + RUN(500)) && !/[\u2013\u2014]/.test(x)));
a = alert('red', 'tests', { STUB_NO_ASSIGN: 'someone' });
check('alert: an owner that cannot be assigned still gets the issue opened', a.code === 0 && /opened #12/.test(a.out) && a.calls.length === 4 && !a.calls[3].some(x => /^assignees/.test(x)), a);
a = alert('red', 'tests', { STUB_LABEL_THERE: '1' });
check('alert: a label that is already there (every alert after the first) still gets the issue opened', a.code === 0 && /opened #12/.test(a.out) && a.calls.length === 3 && a.calls[2].includes('labels[]=main-red'), a);
// GitHub lists the newest first, and lists pull requests among the issues: the oldest real issue is the one that keeps the story.
const OPEN = JSON.stringify([{ number: 31, body: 'Run: ' + RUN(480) }, { number: 29, body: 'Run: ' + RUN(400), comments: 1 }, { number: 28, pull_request: {} }]);
a = alert('red', 'tests', { STUB_OPEN: OPEN });
check('alert: a red run with an issue already open adds a comment and opens nothing', a.code === 0 && /commented #29/.test(a.out) && a.calls.length === 2 && /POST repos\/someone\/game\/issues\/29\/comments -f body=Still red\./.test(flat(a)), a);
a = alert('green', 'tests', { STUB_OPEN: OPEN });
check('alert: a green run closes the open issue with a comment that names the commit and the run', a.code === 0 && /closed #29/.test(a.out) && a.calls.length === 4 && a.calls[1].join(' ') === 'api repos/someone/game/issues/29/comments?per_page=100&page=1'
  && flat(a).includes('issues/29/comments -f body=Tests pass on main again at commit abcdef0. Run: ' + RUN(500)) && /PATCH repos\/someone\/game\/issues\/29 -f state=closed/.test(flat(a)), a);
// Two merges close together: the first one's run can pass after the second one's run has failed. That older pass must not close the alert.
const SAID = JSON.stringify([{ body: 'Still red. The Tests run on main did not pass. Run: ' + RUN(460) }, { body: 'A note from a person about ' + RUN(999) }]);
a = alert('green', 'tests', { STUB_OPEN: OPEN }, 399);
check('alert: a green run older than the red run that opened the issue leaves it open', a.code === 0 && /left open, run 400 is newer/.test(a.out) && a.calls.length === 2 && !/POST|PATCH/.test(flat(a)), a);
a = alert('green', 'tests', { STUB_OPEN: OPEN, STUB_SAID: SAID }, 450);
check('alert: a green run older than a later "Still red" run leaves it open too', a.code === 0 && /left open, run 460 is newer/.test(a.out) && a.calls.length === 2 && !/POST|PATCH/.test(flat(a)), a);
a = alert('green', 'tests', { STUB_OPEN: OPEN, STUB_SAID: SAID }, 460);
check('alert: the red run itself, run again and green, closes it; so does any newer run', a.code === 0 && /closed #29/.test(a.out) && a.calls.length === 4
  && alert('green', 'tests', { STUB_OPEN: OPEN, STUB_SAID: SAID }, 461).calls.length === 4, a);
a = alert('green', 'tests');
check('alert: a green run with nothing open only looks', a.code === 0 && /nothing open/.test(a.out) && a.calls.length === 1, a);
a = alert('red', 'fold');
check('alert: the after-merge job keeps its own issue under its own label', a.code === 0 && a.calls[0][1].includes('labels=fold-red') && a.calls[2].includes('labels[]=fold-red') && a.calls[2].includes('title=Main is red: the after-merge job failed'), a);
a = alert('red', 'publish');
check('alert: a page that did not update has an issue of its own, which does not call main red', a.code === 0 && a.calls[2].includes('labels[]=publish-red') && a.calls[2].includes('title=The game\'s page did not update') && !/Main is red/.test(flat(a)), a);
a = alert('green', 'tests', { STUB_FAIL: '1' });
check('alert: when GitHub refuses, it warns and leaves the run\'s result alone', a.code === 0 && /^::warning::main-alert: /m.test(a.out), a);
a = alert('amber', 'tests');
check('alert: a wrong word prints the usage as a warning and writes nothing', a.code === 0 && /::warning::main-alert: Usage/.test(a.out) && a.calls.length === 0, a);

// ---------- the Tests workflow plays every part of the screen suites once, side by side ----------
const yml = fs.readFileSync(path.join(root, '.github', 'workflows', 'tests.yml'), 'utf8'), SUITES = require('./shot-parts.js').SUITES;
const plays = [...yml.matchAll(/^ +plays: (.+)$/gm)].flatMap(m => m[1].trim().split(/\s+/)).flatMap(x => { const [s, ps = ''] = x.split(':'); return ps.split(',').map(p => s + ':' + p); }).sort();
const parts = Object.entries(SUITES).flatMap(([s, ps]) => ps.map(p => s + ':' + p)).sort();
check('screens: the job\'s list plays every part of every suite in tests/shot-parts.js exactly once', plays.join() === parts.join(),
  { missing: parts.filter(p => !plays.includes(p)), unknown: plays.filter(p => !parts.includes(p)), twice: plays.filter((p, i) => plays.indexOf(p) !== i) });
const suites = fs.readdirSync(path.join(root, 'tests')).filter(f => /-shots\.js$/.test(f)).map(f => f.slice(0, -3)).sort();
check('screens: every screen suite in tests/ has its parts listed', suites.join() === Object.keys(SUITES).sort().join(), suites);
const jobs = [...yml.slice(yml.indexOf('\njobs:')).matchAll(/^  ([\w-]+):$/gm)].map(m => m[1]).filter(j => j !== 'merge-friendly' && j !== 'alert');
check('main\'s alert waits for every job that runs on main, and any red one turns it on', jobs.length > 1 && jobs.every(j => ((/needs: \[([^\]]*)\]/.exec(yml) || [])[1] || '').split(', ').includes(j) && yml.includes(`needs.${j}.result == 'success'`)), jobs);

// ---------- the game's page: the newest commit of main that passed, with the after-merge commit that follows it ----------
const { pick } = require('../tools/publish.js'), BOT = 'github-actions[bot]', FOLD = 'After merge: fold 1 change note (#9), rules stay v0.100';
const line = (...l) => l.map(([sha, by, subject = 'Merge pull request #9 from someone/x']) => ({ sha, by, subject })), main1 = line(['f3', BOT, FOLD], ['m3', 'someone'], ['m2', 'someone'], ['f1', BOT, FOLD], ['m1', 'someone']);
check('page: the newest commit that passed goes up with the fold that follows it; a merge that failed, and its fold, stay out', pick(main1, ['m1', 'm3']) === 'f3' && pick(main1, ['m1']) === 'f1' && pick(main1, ['m2', 'm1']) === 'm2');
check('page: nothing goes up when nothing passed; a person\'s commit after a pass waits for a pass of its own, whatever its subject says', pick(main1, ['x']) === null && pick(line(['p', 'someone', FOLD], ['m', 'someone']), ['m']) === 'm');
const pub = fs.readFileSync(path.join(root, '.github', 'workflows', 'publish.yml'), 'utf8'), latest = fs.readFileSync(path.join(root, '.github', 'workflows', 'build.yml'), 'utf8');
check('page: publish.yml follows the Tests workflow on main, uploads the folder build.py makes and the site suite plays, and nothing else publishes', /^name: Tests$/m.test(yml) && /workflows: \[Tests\]\n +types: \[completed\]\n +branches: \[main\]/.test(pub)
  && /path: dist\/site\n/.test(pub) && fs.readFileSync(path.join(root, 'build.py'), 'utf8').includes("site(root / 'dist' / 'site')") && !/pages: write|pages\/builds/.test(yml + latest));

done();
