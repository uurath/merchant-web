// The code that rewrites main after every merge, and the alert when main turns red (audit F10, Q-347 item 8 B). Run: node tests/changes.js
// tools/changes.js fold runs on main with nobody watching, and its commit starts no Tests run, so its rules are checked here on a
// small made-up repository in the temp folder: the fold, the guard on the folded tree (folded), the pull request guard (pr) and
// tools/main-alert.js against a stand-in for gh. Nothing here touches this repository or GitHub.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { root, check, done } = require('./lib21.js');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'merchant-changes-'));
const put = (f, text) => { const p = path.join(tmp, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
const get = f => fs.readFileSync(path.join(tmp, f), 'utf8');
const WHO = { GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com', GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_SYSTEM: os.devNull };
const git = (args, when) => cp.execFileSync('git', args, { cwd: tmp, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...WHO, ...(when ? { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when } : {}) } });
const commit = (subject, when) => { git(['add', '-A']); git(['commit', '-q', '-m', subject], when); };
// Runs a tool in the made-up repository; returns its exit code and what it printed.
const tool = (file, args, env = {}) => {
  const r = cp.spawnSync(process.execPath, [path.join(tmp, 'tools', file), ...args], { cwd: tmp, encoding: 'utf8', env: { ...process.env, ...WHO, GITHUB_OUTPUT: '', ...env } });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
};

// ---------- a small repository: the two tools, a changelog with two old entries, an art log, a rules file at v0.99 ----------
['changes.js', 'comments.js', 'main-alert.js'].forEach(f => put('tools/' + f, fs.readFileSync(path.join(root, 'tools', f), 'utf8')));
const INTRO = '# Changelog\n\nThe opening paragraph.\n\n', OLD = '## v0.99 An old entry\n\nOld text.\n\n## v0.98 An older entry\n\nOlder text.\n';
const RULES = "// rules\n(function () {\n  const V = {};\n  V.RULES_VERSION = '0.99'; // set on main after each merge\n  V.STEP = 0.8;\n})();\n";
const ART = '# Art style\n\nThe guide.\n\n## An old art entry\n\nOld art text.\n';
put('docs/CHANGELOG.md', INTRO + OLD);
put('docs/ART-STYLE.md', ART);
put('docs/changes/README.md', '# Change notes\n');
put('src/v21/rules.js', RULES);
git(['init', '-q', '-b', 'main']);
commit('Start', '2026-11-30T12:00:00Z');
put('docs/changes/claude-a.md', 'Version: 0.100\n\n## v0.100 The first change\n\nFirst text.\n');
commit('Merge pull request #7 from someone/claude-a', '2026-12-01T12:00:00Z');
put('docs/changes/claude-b.md', 'Version: none\n\n## The second change (no version)\n\nSecond text.\n');
put('docs/changes/claude-b.art.md', '## A new art entry\n\nNew art text.\n');
commit('The second change (#8)', '2026-12-02T12:00:00Z');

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
check('fold: the art entry is appended to the art log', get('docs/ART-STYLE.md') === ART.trimEnd() + '\n\n## A new art entry\n\n_Merged Dec 2 2026, PR #8._\n\nNew art text.\n');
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
tryBad('rules.js no longer parses', 'src/v21/rules.js', t => t.replace('})();', '}();'), /no longer parses/);
tryBad('the version went down', 'src/v21/rules.js', t => t.replace("'0.100'", "'0.98'"), /went down, from 0\.99 to 0\.98/);
tryBad('the version is not a version', 'src/v21/rules.js', t => t.replace("'0.100'", "'0.1x'"), /not a version like/);
tryBad('an old changelog entry is gone', 'docs/CHANGELOG.md', t => t.replace('Older text.\n', ''), /lost or changed an entry/);
tryBad('the changelog lost its opening paragraph', 'docs/CHANGELOG.md', t => t.replace('The opening paragraph.', ''), /opening paragraph/);
tryBad('a Version line was folded in', 'docs/CHANGELOG.md', t => t.replace('\n\n## v0.100 The first change', '\n\nVersion: 0.100\n\n## v0.100 The first change'), /"Version:" line/);
{ const keep = get('docs/CHANGELOG.md'); put('docs/CHANGELOG.md', keep.replace('Second text.', 'Second text.\n\nVersion: none is what a pull request with no bump writes.'));
  check('folded: an entry that only talks about a Version line still passes', folded('0.100').code === 0, folded('0.100')); put('docs/CHANGELOG.md', keep); }
tryBad('the art log lost old text', 'docs/ART-STYLE.md', t => t.replace('The guide.', ''), /ART-STYLE\.md lost or changed/);
put('docs/changes/claude-left.md', 'Version: none\n\n## Left behind\n\nText.\n');
check('folded: fails when a note is still there', folded('0.100').code === 1 && /claude-left\.md is still there/.test(folded('0.100').out));
fs.unlinkSync(path.join(tmp, 'docs', 'changes', 'claude-left.md'));
check('folded: the clean fold still passes after the bad cases are undone', folded('0.100').code === 0);
commit('After merge: fold 3 change notes', '2026-12-02T12:05:00Z');
const f2 = tool('changes.js', ['fold']);
check('fold: with no notes it changes nothing', f2.code === 0 && /No change notes to fold; rules stay v0\.100/.test(f2.out) && git(['status', '--porcelain']).trim() === '');
check('folded: an empty fold passes', folded('0.100').code === 0);

// ---------- the pull request guard ----------
const pr = () => tool('changes.js', ['pr', 'HEAD^1']);
put('docs/changes/claude-c.md', 'Version: 0.101\n\n## v0.101 A good change\n\nText.\n');
put('src/v21/rules.js', get('src/v21/rules.js').replace('V.STEP = 0.8', 'V.STEP = 0.7'));
commit('A good pull request', '2026-12-03T12:00:00Z');
check('pr: a note and a rules change, with the version left alone, passes', pr().code === 0, pr());
git(['reset', '-q', '--hard', 'HEAD^1']);
put('src/v21/rules.js', get('src/v21/rules.js').replace("'0.100'", "'0.101'"));
put('docs/CHANGELOG.md', get('docs/CHANGELOG.md').replace('## v0.99', '## v0.101 Written by hand\n\nText.\n\n## v0.99'));
put('docs/ART-STYLE.md', get('docs/ART-STYLE.md') + '\n## Appended by hand\n\nText.\n');
commit('A pull request that writes the shared lines', '2026-12-03T12:00:00Z');
const bad = pr();
check('pr: no note, a changelog entry, the version and an appended art entry each fail with the fix', bad.code === 1 && /No change note/.test(bad.out) && /CHANGELOG\.md gains a new/.test(bad.out)
  && /V\.RULES_VERSION changes from 0\.100 to 0\.101/.test(bad.out) && /ART-STYLE\.md gains lines at its end/.test(bad.out) && /4 problem\(s\)/.test(bad.out), bad);
git(['reset', '-q', '--hard', 'HEAD^1']);
put('docs/changes/claude-d.md', 'Version: 0.101\n\n## A heading that does not name the version\n\nText.\n');
commit('A pull request whose note is malformed', '2026-12-03T12:00:00Z');
check('pr: a note that claims a version its heading does not name fails', pr().code === 1 && /claims 0\.101 but its heading does not name v0\.101/.test(pr().out));
git(['reset', '-q', '--hard', 'HEAD^1']);

// ---------- the alert when main turns red ----------
// A stand-in for gh: it records each call and answers the list of open issues from STUB_OPEN.
const bin = path.join(tmp, 'bin'), calls = path.join(tmp, 'gh-calls.txt');
put('bin/gh', `#!${process.execPath}
const fs = require('fs'), a = process.argv.slice(2);
fs.appendFileSync(process.env.STUB_CALLS, JSON.stringify(a) + '\\n');
if (process.env.STUB_FAIL) { console.error('HTTP 403: Resource not accessible by integration'); process.exit(1); }
if (a.includes('assignees[]=' + (process.env.STUB_NO_ASSIGN || '-'))) { console.error('HTTP 422: Validation Failed'); process.exit(1); }
if (a.includes('-X')) console.log(JSON.stringify({ number: 12 }));
else console.log(process.env.STUB_OPEN || '[]');
`);
fs.chmodSync(path.join(bin, 'gh'), 0o755);
const alert = (state, kind, env = {}) => {
  fs.writeFileSync(calls, '');
  const r = tool('main-alert.js', [state, kind, 'https://example.com/run/1'], { PATH: bin + path.delimiter + process.env.PATH, STUB_CALLS: calls, GITHUB_REPOSITORY: 'someone/game', GITHUB_REPOSITORY_OWNER: 'someone', GITHUB_SHA: 'abcdef0123456789', ...env });
  return { ...r, calls: fs.readFileSync(calls, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) };
};
const flat = r => r.calls.map(c => c.join(' ')).join('\n');
let a = alert('red', 'tests');
check('alert: a red Tests run with no open issue opens one, labelled and assigned to the owner', a.code === 0 && /opened #12/.test(a.out) && a.calls.length === 3
  && a.calls[0].join(' ') === 'api repos/someone/game/issues?state=open&labels=main-red&per_page=20' && /POST repos\/someone\/game\/labels/.test(flat(a))
  && /POST repos\/someone\/game\/issues -f title=Main is red: the Tests run did not pass/.test(flat(a)) && a.calls[2].includes('labels[]=main-red') && a.calls[2].includes('assignees[]=someone'), a);
check('alert: the issue names the commit and the run, in plain words with no long dash', a.calls[2].some(x => /^body=The Tests run on main did not pass at commit abcdef0 /.test(x) && x.includes('https://example.com/run/1') && !/[\u2013\u2014]/.test(x)));
a = alert('red', 'tests', { STUB_NO_ASSIGN: 'someone' });
check('alert: an owner that cannot be assigned still gets the issue opened', a.code === 0 && /opened #12/.test(a.out) && a.calls.length === 4 && !a.calls[3].some(x => /^assignees/.test(x)), a);
const OPEN = JSON.stringify([{ number: 31 }, { number: 30, pull_request: {} }, { number: 29 }]);
a = alert('red', 'tests', { STUB_OPEN: OPEN });
check('alert: a red run with an issue already open adds a comment and opens nothing', a.code === 0 && /commented #29/.test(a.out) && a.calls.length === 2 && /POST repos\/someone\/game\/issues\/29\/comments -f body=Still red\./.test(flat(a)), a);
a = alert('green', 'tests', { STUB_OPEN: OPEN });
check('alert: a green run closes the open issue with a comment', a.code === 0 && /closed #29/.test(a.out) && a.calls.length === 3 && /issues\/29\/comments -f body=Tests pass on main again at commit abcdef0/.test(flat(a)) && /PATCH repos\/someone\/game\/issues\/29 -f state=closed/.test(flat(a)), a);
a = alert('green', 'tests');
check('alert: a green run with nothing open only looks', a.code === 0 && /nothing open/.test(a.out) && a.calls.length === 1, a);
a = alert('red', 'fold');
check('alert: the after-merge job keeps its own issue under its own label', a.code === 0 && a.calls[0][1].includes('labels=fold-red') && a.calls[2].includes('labels[]=fold-red') && a.calls[2].includes('title=Main is red: the after-merge job failed'), a);
a = alert('green', 'tests', { STUB_FAIL: '1' });
check('alert: when GitHub refuses, it warns and leaves the run\'s result alone', a.code === 0 && /^::warning::main-alert: /m.test(a.out), a);
a = alert('amber', 'tests');
check('alert: a wrong word prints the usage as a warning and writes nothing', a.code === 0 && /::warning::main-alert: Usage/.test(a.out) && a.calls.length === 0, a);

fs.rmSync(tmp, { recursive: true, force: true });
done();
