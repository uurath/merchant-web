// The alert when main turns red (audit F10, Q-347 item 8 B). A red main used to show only on the Actions tab. Now the Tests workflow
// (on a push to main), the after-merge job (Latest build) and Publish the game open an issue, assigned to the repository's owner, and close it again
// once the same check passes. Each check keeps its own issue under its own label, so a green Tests run never closes an alert about
// the fold, and a clean fold never closes an alert about Tests.
//
//   node tools/main-alert.js red tests|fold|publish RUN_URL     open the issue, or add a comment to the one already open
//   node tools/main-alert.js green tests|fold|publish RUN_URL   close the open issue, if there is one and no newer run is red
//
// Needs gh on the path, GH_TOKEN with issues: write, GITHUB_REPOSITORY and GITHUB_SHA (a GitHub runner sets the last two).
// The alert never changes a run's result: when GitHub refuses a call it prints a warning and exits 0.
const cp = require('child_process');

const KINDS = {
  tests: {
    label: 'main-red',
    about: 'The Tests run did not pass on main',
    title: 'Main is red: the Tests run did not pass',
    red: (sha, url) => [
      `The Tests run on main did not pass at commit ${sha} (it failed or was cut off).`,
      `Run: ${url}`,
      'What it means: the game\'s page keeps the last version that passed, and gets no newer one until main passes again. If a check failed, open pull requests fail the same check until main is fixed. If the run was only cut off or cancelled, nothing is known to be broken: start it again from the run page.',
      'What to do: open the run and read the first failing step. Fix main with a small pull request, or revert the merge that broke it.',
      'This issue closes by itself when a Tests run on main passes again.',
    ],
    green: (sha, url) => `Tests pass on main again at commit ${sha}. Run: ${url}`,
  },
  fold: {
    label: 'fold-red',
    about: 'The after-merge job failed on main',
    title: 'Main is red: the after-merge job failed',
    red: (sha, url) => [
      `The after-merge job (fold the change notes, quick checks, push) failed in the run that commit ${sha} started, so its commit was not pushed.`,
      `Run: ${url}`,
      'What it means: main holds the merged pull request, but its change note is not in docs/CHANGELOG.md yet and V.RULES_VERSION was not raised. The game shows the old version number until this is fixed.',
      'What to do: open the run and read the failing step. If the quick checks failed, main itself is broken: fix it with a small pull request. The next merge folds every waiting note, so nothing is lost.',
      'This issue closes by itself when the after-merge job passes again.',
    ],
    green: (sha, url) => `The after-merge job passes again at commit ${sha}. Run: ${url}`,
  },
  publish: {
    label: 'publish-red',
    about: 'The game\'s page did not update',
    title: 'The game\'s page did not update',
    red: (sha, url) => [
      `Main passed its checks, but the newest version did not reach the game\'s page (main was at commit ${sha}).`,
      `Run: ${url}`,
      'What it means: the page still works and shows the version before.',
      'What to do: open the run and press Re-run failed jobs. If it fails again, read the first failing step, and see that Settings, Pages, Source says GitHub Actions.',
      'This issue closes by itself when a later version reaches the page.',
    ],
    green: (sha, url) => `The game\'s page updates again. Run: ${url}`,
  },
};

const STILL = 'Still red. '; // opens the comment a later red run adds
const gh = args => cp.execFileSync('gh', ['api', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
// -f sends a value as plain text, so a body that starts with @ is never read as a file name.
const fields = o => Object.entries(o).flatMap(([k, v]) => (Array.isArray(v) ? v.flatMap(x => ['-f', `${k}[]=${x}`]) : ['-f', `${k}=${v}`]));
// The newest run a text names. GitHub numbers runs in the order they start, so the higher number is the newer run; 0 when none is named.
const runOf = text => Math.max(0, ...[...String(text || '').matchAll(/\/actions\/runs\/(\d+)/g)].map(m => +m[1]));

const run = (state, kind, url, env = process.env) => {
  const K = KINDS[kind], repo = env.GITHUB_REPOSITORY, sha = String(env.GITHUB_SHA || '').slice(0, 7) || 'unknown';
  if (!K || !['red', 'green'].includes(state) || !url || !repo) return { error: 'Usage: node tools/main-alert.js red|green tests|fold|publish RUN_URL (with GITHUB_REPOSITORY set)' };
  const open = JSON.parse(gh([`repos/${repo}/issues?state=open&labels=${K.label}&per_page=20`])).filter(i => !i.pull_request);
  const issue = open.length ? open[open.length - 1] : null; // the oldest open one keeps the whole story
  if (state === 'green') {
    if (!issue) return { did: 'nothing open' };
    // Two merges close together: the first one's run can pass after the second one's run has failed. That older pass says nothing
    // about main as it is now, so it leaves the alert open. The issue and each "Still red" comment name the run that failed.
    const page = Math.max(1, Math.ceil((issue.comments || 0) / 100)); // the newest comments are on the last page
    const said = JSON.parse(gh([`repos/${repo}/issues/${issue.number}/comments?per_page=100&page=${page}`])).map(c => String(c.body || '')).filter(b => b.startsWith(STILL));
    const red = runOf([issue.body, ...said].join('\n')), mine = runOf(url);
    if (mine && red > mine) return { did: `left open, run ${red} is newer than this one and did not pass`, number: issue.number };
    gh(['-X', 'POST', `repos/${repo}/issues/${issue.number}/comments`, ...fields({ body: K.green(sha, url) })]);
    gh(['-X', 'PATCH', `repos/${repo}/issues/${issue.number}`, ...fields({ state: 'closed' })]);
    return { did: 'closed', number: issue.number };
  }
  const body = K.red(sha, url).join('\n\n');
  if (issue) {
    gh(['-X', 'POST', `repos/${repo}/issues/${issue.number}/comments`, ...fields({ body: STILL + body })]);
    return { did: 'commented', number: issue.number };
  }
  try { gh(['-X', 'POST', `repos/${repo}/labels`, ...fields({ name: K.label, color: 'B60205', description: K.about })]); } catch (e) { /* the label is already there */ }
  const owner = env.GITHUB_REPOSITORY_OWNER || repo.split('/')[0];
  let made;
  try { made = gh(['-X', 'POST', `repos/${repo}/issues`, ...fields({ title: K.title, body, labels: [K.label], assignees: [owner] })]); }
  catch (e) { made = gh(['-X', 'POST', `repos/${repo}/issues`, ...fields({ title: K.title, body, labels: [K.label] })]); } // an owner that cannot be assigned (an organisation)
  return { did: 'opened', number: JSON.parse(made).number };
};

module.exports = { run, KINDS };

if (require.main === module) {
  const [state, kind, url] = process.argv.slice(2);
  let r;
  try { r = run(state, kind, url); } catch (e) { r = { error: String((e.stderr || e.message || e)).trim().split('\n')[0] }; }
  if (r.error) { console.log(`::warning::main-alert: ${r.error}`); process.exit(0); }
  console.log(`main-alert (${kind}, ${state}): ${r.did}${r.number ? ' #' + r.number : ''}`);
}
