export const EXIT = { ok: 0, runtime: 1, usage: 2, auth: 3, notFound: 4 } as const;

/** A failure with a machine-readable code and the process exit code it maps to. */
export class CliError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly exitCode: number = EXIT.runtime,
  ) {
    super(message);
  }
}

let jsonMode = false;
let colorMode = false;

export function configureOutput(json: boolean, noColor: boolean): void {
  jsonMode = json;
  colorMode = !json && !noColor && !process.env.NO_COLOR && process.stdout.isTTY === true;
}

export function isJsonMode(): boolean {
  return jsonMode;
}

export function dim(text: string): string {
  return colorMode ? `\x1b[2m${text}\x1b[0m` : text;
}

export function bold(text: string): string {
  return colorMode ? `\x1b[1m${text}\x1b[0m` : text;
}

export function printJson(value: unknown): void {
  process.stdout.write(JSON.stringify(value) + '\n');
}

export function print(line = ''): void {
  process.stdout.write(line + '\n');
}

export function warn(line: string): void {
  process.stderr.write(line + '\n');
}

/** Prints rows left-aligned into columns sized to their widest visible cell. */
export function printTable(rows: string[][]): void {
  const widths: number[] = [];
  for (const row of rows) {
    row.forEach((cell, i) => {
      widths[i] = Math.max(widths[i] ?? 0, visibleWidth(cell));
    });
  }
  for (const row of rows) {
    const line = row
      .map((cell, i) => (i === row.length - 1 ? cell : cell + ' '.repeat((widths[i] ?? 0) - visibleWidth(cell))))
      .join('  ')
      .trimEnd();
    print(line);
  }
}

function visibleWidth(text: string): number {
  return text.replace(/\x1b\[[0-9;]*m/g, '').length;
}
