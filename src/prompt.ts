import { createInterface } from 'node:readline';

/** Reads a line from stdin without echoing it. Requires a TTY. */
export function promptHidden(label: string): Promise<string> {
  return new Promise((resolve) => {
    process.stderr.write(label);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    let value = '';
    const onData = (chunk: Buffer) => {
      for (const byte of chunk) {
        if (byte === 3) process.exit(130);
        if (byte === 13 || byte === 10) {
          process.stdin.off('data', onData);
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stderr.write('\n');
          return resolve(value);
        }
        if (byte === 127 || byte === 8) value = value.slice(0, -1);
        else if (byte >= 32) value += String.fromCharCode(byte);
      }
    };
    process.stdin.on('data', onData);
  });
}

/** Asks a yes/no question on stderr and resolves true only for an explicit yes. */
export function confirm(question: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  return new Promise((resolve) => {
    rl.question(`${question} [y/N] `, (answer) => {
      rl.close();
      resolve(/^y(es)?$/i.test(answer.trim()));
    });
  });
}
