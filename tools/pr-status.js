// One line on a pull request's page, beside its checks: a commit status with its own name, a tick or a cross, and up to 140 characters
// of plain text, so a result can be read on a phone without opening the run. Used by tools/claims.js and tools/balance-check.js.
// Needs gh on the path and GH_TOKEN with statuses: write (a pull request from a fork has no such token: the caller prints a warning).
const cp = require('child_process');

const gh = args => cp.execFileSync('gh', ['api', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
const short = text => (text.length > 140 ? text.slice(0, 137) + '...' : text); // GitHub refuses a longer one
const why = e => String(e.stderr || e.message || e).trim().split('\n')[0];

// ok: true a tick, false a cross. url: where the line's Details link goes.
const post = ({ repo, sha, name, ok, text, url }) =>
  gh(['-X', 'POST', `repos/${repo}/statuses/${sha}`, '-f', `state=${ok ? 'success' : 'failure'}`, '-f', `context=${name}`, '-f', `description=${short(text)}`, ...(url ? ['-f', `target_url=${url}`] : [])]);

module.exports = { gh, post, short, why };
