import { describe, expect, it } from 'vitest';
import { intFlag, parseArgs, requirePositional, stringFlag } from './args.js';

function caught(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error('expected a throw');
}

describe('parseArgs', () => {
  it('separates positionals from flags', () => {
    expect(parseArgs(['add', 'Write docs', '--column', 'To Do'])).toEqual({
      positional: ['add', 'Write docs'],
      flags: { column: 'To Do' },
    });
  });

  it('accepts --flag=value', () => {
    expect(parseArgs(['create', 'x', '--days=14']).flags).toEqual({ days: '14' });
  });

  it('treats known switches as booleans without eating the next token', () => {
    expect(parseArgs(['ls', '--all', '--json'])).toEqual({ positional: ['ls'], flags: { all: true, json: true } });
  });

  it('maps -h and -v', () => {
    expect(parseArgs(['-h']).flags).toEqual({ help: true });
    expect(parseArgs(['-v']).flags).toEqual({ version: true });
  });

  it('passes everything after -- through as positional', () => {
    expect(parseArgs(['add', '--', '--not-a-flag']).positional).toEqual(['add', '--not-a-flag']);
  });

  it('rejects a value flag with no value', () => {
    expect(() => parseArgs(['add', 'x', '--column'])).toThrow(/needs a value/);
  });

  it('allows an empty string value', () => {
    expect(stringFlag(parseArgs(['edit', 'x', '--desc', '']), 'desc')).toBe('');
  });

  it('rejects a non-integer --position', () => {
    expect(() => intFlag(parseArgs(['mv', 'a', 'b', '--position', 'x']), 'position')).toThrow(/integer/);
  });

  it('reports missing positionals as usage errors', () => {
    expect(caught(() => requirePositional(parseArgs(['add']), 1, 'title'))).toMatchObject({ exitCode: 2 });
  });
});
