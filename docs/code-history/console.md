# Comment history: src/v21/console.js

The comments of src/v21/console.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant developer console (Dec 8 2026, from Jacob: "You can decide the commands that most games use; just be logical about it").
A Valve-style console: the ~ key (backtick) on a keyboard, or five quick taps on the turn label in a game or on the rules
version on the menu. It replaces the Design tools menu and the Test suite tools panel. Off in the public build unless the
address has ?dev (remembered on the device until `dev off`); on for a local copy (file:// or localhost).
Every cheat goes through the game record as a logged 'debug' action (V.applyLogged in save.js), so a cheated game still
replays move for move, and the game is flagged (app.debug: DEV in the top bar, the summary says so, the campaign ignores it).
The pure parts (gating, parser, completion, the command table and runner) take a context object and run in Node for the tests
(tests/console.js); M.ui21Console builds the screen.
```

### `{ name: 'versus', args: '', group: 'pages', help: 'The Versu...` (line 116)

```text
v0.98: Versus, was ffa
```

### `{ name: 'campaigns', args: '', group: 'pages', help: 'The Ca...` (line 117)

```text
v0.98: Campaigns, was map
```

### `{ name: 'unlock', args: '', group: 'settings', help: 'Open e...` (line 201)

```text
v0.127 (Q-325 item 1 B): test a campaign whose unlock is not earned yet; v0.128: or one that is retired (The Bandit King)
```
