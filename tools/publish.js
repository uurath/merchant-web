// Which commit of main the game's page shows (.github/workflows/publish.yml): the newest one whose Tests run passed. The after-merge commit
// that follows it (build.yml: the change notes folded, the version number set) goes with it: a push with the workflow's token starts no Tests
// run, and build.yml checks that commit itself before the push.
//
//   node tools/publish.js    writes sha=<commit> to GITHUB_OUTPUT, or says why there is nothing to publish
//
// Needs the history of main as origin/main, gh on the path, GH_TOKEN with actions: read and pages: read, and GITHUB_REPOSITORY.
const cp = require('child_process'), fs = require('fs');

const folds = c => c.by === 'github-actions[bot]' && c.subject.startsWith('After merge: ');
// line: main's commits, newest first, { sha, by, subject }; passed: the commits whose Tests run passed.
const pick = (line, passed) => {
  let i = line.findIndex(c => passed.includes(c.sha));
  if (i < 0) return null;
  while (i > 0 && folds(line[i - 1])) i--;
  return line[i].sha;
};

module.exports = { pick };

if (require.main === module) {
  const run = (cmd, args) => cp.execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }), api = p => JSON.parse(run('gh', ['api', `repos/${process.env.GITHUB_REPOSITORY}/${p}`]));
  if (api('pages').build_type === 'legacy') {
    console.log('::notice::GitHub Pages still publishes straight from the main branch. To publish only what passed its checks: Settings, Pages, Source: GitHub Actions.');
    process.exit(0);
  }
  const line = run('git', ['log', '--first-parent', '-300', '--format=%H%x09%an%x09%s', 'origin/main']).trim().split('\n').map(l => { const [sha, by, ...s] = l.split('\t'); return { sha, by, subject: s.join('\t') }; });
  // A run on a pull request from a fork whose branch is called main is listed too; its commit is not one of main's, but it is left out by its event all the same.
  const passed = api('actions/workflows/tests.yml/runs?branch=main&status=success&per_page=50').workflow_runs.filter(r => r.event !== 'pull_request').map(r => r.head_sha);
  const sha = pick(line, passed);
  if (!sha) { console.log('::notice::No commit on main has passed its Tests run lately, so the page stays as it is.'); process.exit(0); }
  console.log('Publishing ' + run('git', ['log', '-1', '--format=%h %s', sha]).trim());
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `sha=${sha}\n`);
}
