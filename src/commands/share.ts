import { boolFlag, stringFlag, type Args } from '../args.js';
import { boardRevokeViewToken, boardViewToken } from '../api.js';
import { resolveTarget, shareUrl } from '../config.js';
import { isJsonMode, print, printJson } from '../output.js';

export async function share(args: Args): Promise<void> {
  const target = resolveTarget(stringFlag(args, 'board'));

  if (boolFlag(args, 'revoke')) {
    await boardRevokeViewToken(target.id, target.password);
    if (isJsonMode()) return printJson({ ok: true, revoked: true });
    return print('Share link revoked.');
  }

  const token = await boardViewToken(target.id, target.password);
  if (isJsonMode()) return printJson({ token, url: shareUrl(token) });
  print(shareUrl(token));
}
