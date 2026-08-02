import { boolFlag, intFlag, requirePositional, stringFlag, type Args } from '../args.js';
import { boardCreate, boardDelete, boardRead, boardRename, boardSetPassword } from '../api.js';
import {
  boardUrl,
  readConfig,
  removeBoard,
  resolveTarget,
  saveBoard,
  slugify,
  uniqueAlias,
} from '../config.js';
import { CliError, EXIT, bold, dim, isJsonMode, print, printJson, printTable } from '../output.js';
import { confirm, promptHidden } from '../prompt.js';

export async function create(args: Args): Promise<void> {
  const name = requirePositional(args, 1, 'name');
  const extraColumns = (stringFlag(args, 'columns') ?? '')
    .split(',')
    .map((column) => column.trim())
    .filter(Boolean);
  const days = intFlag(args, 'days') ?? 60;
  const password = stringFlag(args, 'password') ?? null;

  const id = await boardCreate(name, password, extraColumns, days);
  const alias = stringFlag(args, 'alias') ?? uniqueAlias(slugify(name), readConfig().boards);
  saveBoard(alias, password ? { id, password } : { id });

  if (isJsonMode()) return printJson({ id, name, alias, url: boardUrl(id), columns: ['Backlog', ...extraColumns] });
  print(`Created ${bold(name)}`);
  print(`  id     ${id}`);
  print(`  alias  ${alias}`);
  print(`  url    ${boardUrl(id)}`);
}

export async function board(args: Args): Promise<void> {
  const target = resolveTarget(stringFlag(args, 'board'));
  const data = await boardRead(target.id, target.password);
  const counts = new Map(data.columns.map((column) => [column.id, 0]));
  for (const card of data.cards) counts.set(card.column_id, (counts.get(card.column_id) ?? 0) + 1);

  if (isJsonMode()) {
    return printJson({
      id: data.board.id,
      name: data.board.name,
      createdAt: data.board.created_at,
      expiresAt: data.board.expires_at,
      requiresPassword: data.board.requires_password,
      url: boardUrl(data.board.id),
      cardCount: data.cards.length,
      columns: data.columns.map((column) => ({
        id: column.id,
        name: column.name,
        position: column.position,
        cardCount: counts.get(column.id) ?? 0,
      })),
    });
  }

  print(bold(data.board.name));
  print(`  id       ${data.board.id}`);
  print(`  expires  ${data.board.expires_at.slice(0, 10)}`);
  print(`  password ${data.board.requires_password ? 'yes' : 'no'}`);
  print(`  url      ${boardUrl(data.board.id)}`);
  print();
  printTable(data.columns.map((column) => [column.name, dim(String(counts.get(column.id) ?? 0))]));
}

export async function rename(args: Args): Promise<void> {
  const target = resolveTarget(stringFlag(args, 'board'));
  const name = requirePositional(args, 1, 'name');
  await boardRename(target.id, target.password, name);

  if (isJsonMode()) return printJson({ ok: true, id: target.id, name });
  print(`Renamed to ${bold(name)}.`);
}

export async function password(args: Args): Promise<void> {
  const target = resolveTarget(stringFlag(args, 'board'));
  const remove = boolFlag(args, 'remove');
  const set = stringFlag(args, 'set');
  if (remove && set !== undefined) {
    throw new CliError('usage', 'Pass either --set <pw> or --remove, not both.', EXIT.usage);
  }

  let next = remove ? '' : set;
  if (next === undefined) {
    if (!process.stdin.isTTY) throw new CliError('usage', 'Pass --set <pw> or --remove.', EXIT.usage);
    next = await promptHidden('New password (empty to remove): ');
  }

  await boardSetPassword(target.id, target.password, next);
  if (target.alias) saveBoard(target.alias, next ? { id: target.id, password: next } : { id: target.id }, false);

  if (isJsonMode()) return printJson({ ok: true, id: target.id, requiresPassword: next !== '' });
  print(next ? 'Password updated.' : 'Password removed.');
}

export async function remove(args: Args): Promise<void> {
  const target = resolveTarget(stringFlag(args, 'board'));
  if (!boolFlag(args, 'yes')) {
    if (!process.stdin.isTTY) {
      throw new CliError('confirm_required', 'Refusing to delete without --yes.', EXIT.usage);
    }
    const data = await boardRead(target.id, target.password);
    if (!(await confirm(`Permanently delete '${data.board.name}' and all its cards?`))) {
      throw new CliError('cancelled', 'Cancelled.', EXIT.usage);
    }
  }

  await boardDelete(target.id, target.password);
  for (const [alias, entry] of Object.entries(readConfig().boards)) {
    if (entry.id === target.id) removeBoard(alias);
  }

  if (isJsonMode()) return printJson({ ok: true, id: target.id });
  print('Board deleted.');
}
