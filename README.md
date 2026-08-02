# kanbanthing

Drive a [KanbanThing](https://www.kanbanthing.com) board from your terminal — for humans, and for AI agents that need a shared task board.

Zero runtime dependencies. It talks straight to the product's existing Postgres RPC endpoints over `fetch`.

## Install

Not on npm yet. Once published:

```sh
npm i -g kanbanthing     # installs the `kanban` binary
npx kanbanthing board    # or run it without installing
```

Until then, run it from a clone:

```sh
git clone https://github.com/tronschell/kanban-cli.git
cd kanban-cli && npm install && npm run build
node dist/cli.js help
```

Requires Node 20 or newer.

## 60-second quickstart

```sh
kanban create "Sprint 12" --columns "To Do,Doing,Done"
kanban add "Write the migration" --due +3d
kanban add "Review PR 41" --column Doing
kanban ls
kanban mv "Review PR 41" Done
kanban share
```

`create` saves the new board and makes it current, so every later command targets it. To pick up a board you made in the browser:

```sh
kanban login https://kanbanthing.com/board?id=<uuid>
```

## Commands

| Command | What it does |
| --- | --- |
| `kanban login <board-id\|board-url> [--alias <name>] [--password <pw>]` | Verify and save a board's credentials. |
| `kanban logout [alias]` | Forget a saved board (defaults to the current one). |
| `kanban boards` | List saved boards; `*` marks the current one. |
| `kanban use <alias>` | Make a saved board current. |
| `kanban create <name> [--columns "To Do,Doing,Done"] [--days 60] [--password <pw>] [--alias <name>]` | Create a board and save it. |
| `kanban board` | Show name, expiry, columns and card counts. |
| `kanban ls [--column <name>] [--all]` | List cards grouped by column. `--all` also shows empty columns. |
| `kanban add <title> [--column <name>] [--desc <text>] [--due <date>] [--color <hex>]` | Append a card. |
| `kanban mv <card> <column> [--position <n>]` | Move a card; without `--position` it appends. |
| `kanban edit <card> [--title <t>] [--desc <d>] [--due <date>] [--color <c>]` | Change a card. |
| `kanban rm <card>` | Delete a card. |
| `kanban columns` | List columns with card counts. |
| `kanban column add <name> [--position <n>]` | Add a column. |
| `kanban column rename <name> <new>` | Rename a column. |
| `kanban column rm <name>` | Delete a column **and its cards**. |
| `kanban rename <name>` | Rename the board. |
| `kanban password [--set <pw>] [--remove]` | Set or remove the board password. |
| `kanban share [--revoke]` | Print or rotate the read-only share link. |
| `kanban delete [--yes]` | Permanently delete the board. |
| `kanban version` | Print the installed version. |
| `kanban help [command]` | Help, overall or for one command. |

Global flags: `--json`, `--board <alias|uuid>`, `--no-color`, `--help`, `--version`.

### Referring to things

- **Cards** resolve by full uuid, by uuid prefix of 4+ characters, or by exact case-insensitive title. Ambiguous matches are an error listing the candidates.
- **Columns** resolve by exact case-insensitive name, else by a unique case-insensitive prefix.
- **Dates** (`--due`) accept `2026-08-14`, a full ISO timestamp, `today`, `tomorrow`, `+3d` or `+2w`. Pass an empty value (`--due ""`) to clear.
- **`add`** appends to the first column after Backlog unless you pass `--column`.

### Which board a command targets

1. `--board <alias|uuid>`
2. `KANBAN_BOARD` (alias or uuid)
3. the `current` alias in `~/.kanban/config.json`

`KANBAN_PASSWORD` overrides the stored password for that run.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `KANBAN_BOARD` | Board alias or uuid to target, overriding the saved current board. |
| `KANBAN_PASSWORD` | Board password, overriding the stored one. Useful in CI. |
| `KANBAN_CONFIG_DIR` | Where credentials live. Default `~/.kanban`. |
| `KANBAN_NO_UPDATE_CHECK` | Set to `1` to disable the update check entirely. |
| `NO_COLOR` | Standard opt-out; disables ANSI colour. |
| `KANBAN_SUPABASE_URL` | Point the CLI at your own Supabase project. |
| `KANBAN_SUPABASE_ANON_KEY` | Anon key for that project. |

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Success. |
| `1` | Runtime or network error. |
| `2` | Usage error (bad flags, ambiguous match, refused confirmation). |
| `3` | Auth failure — wrong or missing board password. |
| `4` | Not found — board, card or column. |

## JSON mode

`--json` works on every command. It prints exactly one JSON object to stdout and nothing else; diagnostics always go to stderr. Errors print `{"error":{"code":"...","message":"..."}}` to stderr and set the exit code above.

```sh
kanban ls --json | jq '.cards[] | select(.column == "Doing") | .title'
```

See [AGENTS.md](AGENTS.md) for the response shapes and non-interactive recipes.

## Security

Read this before putting anything sensitive on a board.

- **The board id is the capability.** KanbanThing has no user accounts. Anyone holding a board's uuid can read and write it unless the board has a password. Treat board ids like secrets.
- **A board password is checked server-side against a bcrypt hash**, which means the client must send the plaintext on every call. The CLI therefore stores your password **in plaintext** in `~/.kanban/config.json` — the same tradeoff the web app makes with `localStorage`. If that is not acceptable, omit `--password`, leave nothing stored, and pass `KANBAN_PASSWORD` per invocation instead.
- The config directory is created with mode `0o700` and the file with `0o600`. Those modes are no-ops on Windows; on Windows the file is protected only by your user profile's ACL.
- The CLI never prints your stored password or the Supabase anon key. The anon key is public by design — it already ships to every browser that loads the site.
- `kanban share` mints a **read-only** token. Anyone with that link can read the board but cannot change it. `kanban share --revoke` invalidates it.
- Boards expire automatically (`--days`, 1–60, clamped server-side) and are deleted after expiry.

## Update check

After a successful command the CLI may fetch `https://kanbanthing.com/api/cli/version?v=<your version>` and cache the answer in `~/.kanban/update.json` for 24 hours. If a newer version exists it prints one dim line to **stderr**; it never changes the exit code, never delays your output, and fails silently when offline (2-second timeout).

The request sends only your installed version number — no board ids, no board contents, no identifiers.

It is skipped entirely when `--json` is set, when stdout is not a TTY (so scripts and agents never see it), or when `KANBAN_NO_UPDATE_CHECK=1`.

**The CLI never updates itself.** It only tells you a newer version exists; npm is the delivery channel. Run `npm i -g kanbanthing` yourself.

## Self-hosting

Point the CLI at your own Supabase project running the same schema:

```sh
export KANBAN_SUPABASE_URL="https://yourproject.supabase.co"
export KANBAN_SUPABASE_ANON_KEY="your-anon-key"
```

## Development

```sh
npm install
npm run build      # tsc -> dist/
npm run typecheck
npm test           # vitest
```

## License

MIT © Tron Schell
