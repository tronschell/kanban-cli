# Changelog

## 0.1.0

First release.

- `login`, `logout`, `boards`, `use` — save and switch between boards in `~/.kanban/config.json`.
- `create`, `board`, `rename`, `password`, `share`, `delete` — board lifecycle, including read-only share links.
- `ls`, `add`, `mv`, `edit`, `rm` — cards, with resolution by uuid, uuid prefix or title.
- `columns`, `column add|rename|rm` — columns.
- `--json` on every command, with `{"error":{"code","message"}}` on stderr and exit codes `0/1/2/3/4`.
- `KANBAN_BOARD` and `KANBAN_PASSWORD` for non-interactive use; `KANBAN_SUPABASE_URL` and `KANBAN_SUPABASE_ANON_KEY` for self-hosting.
- Update notice on stderr, checked at most once a day, suppressed under `--json`, when stdout is not a TTY, or with `KANBAN_NO_UPDATE_CHECK=1`.
- Zero runtime dependencies.
