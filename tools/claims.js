// The version numbers the open pull requests claim, held against main's and each other's (audit, "Version numbers are picked by hand":
// 6 of 41 numbered pull requests merged behind a higher number, and nothing noticed). `node tools/changes.js pr` checks a pull request
// when it is pushed, but a number goes stale later, when another pull request merges first, and GitHub does not run a check again for
// that. So this runs after every merge (Latest build, after the fold) and on every pull request, looks at all of them and
// puts one line on each that claims a number: a tick, or a cross that says which number to take.
//
//   node tools/claims.js REF     REF is main as it is now (a run can start before a merge and end after it, so CI fetches main first)
//
// A cross on the page is the whole guard: GitHub still lets a pull request with a cross merge. Two open pull requests with the same
// number: the one opened first keeps it. Needs gh, GH_TOKEN (pull-requests: read, statuses: write) and GITHUB_REPOSITORY.
// It never changes a run's result: when GitHub refuses a call it prints a warning and exits 0.
const C = require('./changes.js');
const { gh, post, why } = require('./pr-status.js');

const NAME = 'version number';
const pages = url => { const all = []; for (let page = 1; page <= 30; page++) { const got = JSON.parse(gh([`${url}${url.includes('?') ? '&' : '?'}per_page=100&page=${page}`])); all.push(...got); if (got.length < 100) break; } return all; };

// The numbers one pull request claims: the Version lines of the change notes it adds.
const claimsOf = (repo, pr) => pages(`repos/${repo}/pulls/${pr.number}/files`)
  .filter(f => !['removed', 'modified'].includes(f.status) && /^docs\/changes\/[^/]+\.md$/.test(f.filename) && !/(README|\.art)\.md$/.test(f.filename))
  .map(f => C.parse(f.filename, Buffer.from(JSON.parse(gh([`repos/${repo}/contents/${encodeURI(f.filename)}?ref=${pr.head.sha}`])).content, 'base64').toString('utf8')))
  .filter(n => n.version).map(n => ({ number: pr.number, sha: pr.head.sha, version: n.version }));

// What to say about each claim, given main's number and every open claim, oldest pull request first. Pure, so tests/changes.js can check it.
const judge = (main, open) => {
  const claims = [...open].sort((a, b) => a.number - b.number), good = claims.filter(c => !C.claimProblem(c.version, main));
  const held = [main, ...good.map(c => c.version)]; // and every number handed out below, so two pull requests are never sent to the same one
  const take = () => { held.push(C.nextVersion(held)); return `take v${held[held.length - 1]} before merging`; };
  return claims.map(c => {
    const p = C.claimProblem(c.version, main), twin = claims.find(o => o.version === c.version && o.number < c.number);
    if (p) return { ...c, ok: false, text: `${p}: ${take()}` };
    if (twin) return { ...c, ok: false, text: `v${c.version} is also claimed by #${twin.number}, opened first: ${take()}` };
    const first = good.filter(o => o.number !== c.number && C.cmp(o.version, c.version) < 0).sort((a, b) => C.cmp(a.version, b.version) || a.number - b.number)[0];
    return { ...c, ok: true, text: `v${c.version} is free` + (first ? `. Merge #${first.number} (v${first.version}) first, or it has to take a new number` : ` and above main's v${main}`) };
  });
};

const run = (ref, env = process.env) => {
  const repo = env.GITHUB_REPOSITORY, main = ref && C.versionAt(ref);
  if (!repo || !main) return { error: !repo ? 'GITHUB_REPOSITORY is not set' : `Usage: node tools/claims.js REF (main's version could not be read at "${ref || ''}")` };
  const url = `${env.GITHUB_SERVER_URL || 'https://github.com'}/${repo}/blob/main/docs/changes/README.md`;
  const missed = []; // one pull request GitHub would not show must not leave the others with a stale line
  const claims = pages(`repos/${repo}/pulls?state=open&base=main`).flatMap(pr => { try { return claimsOf(repo, pr); } catch (e) { missed.push(`#${pr.number} could not be read: ${why(e)}`); return []; } });
  const said = judge(main, claims);
  // a pull request with two numbered notes gets one line: the first cross, else the first tick
  const lines = [...new Set(said.map(c => c.number))].map(n => said.filter(c => c.number === n).sort((a, b) => a.ok - b.ok)[0]);
  return { main, missed, lines: lines.map(c => { try { post({ repo, sha: c.sha, name: NAME, ok: c.ok, text: c.text, url }); return c; } catch (e) { return { ...c, refused: why(e) }; } }) };
};

module.exports = { judge, run };

if (require.main === module) {
  let r;
  try { r = run(process.argv[2]); } catch (e) { r = { error: why(e) }; }
  if (r.error) { console.log('::warning::claims: ' + r.error); process.exit(0); }
  console.log(`Main is at v${r.main}${r.lines.length ? '' : '; no open pull request claims a number'}`);
  r.missed.forEach(m => console.log('::warning::claims: ' + m));
  r.lines.forEach(c => console.log(`${c.ok ? 'ok  ' : 'STOP'} #${c.number} ${c.text}`) || (c.refused && console.log(`::warning::claims: the line on #${c.number} was not posted: ${c.refused}`)));
}
