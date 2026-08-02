import { describe, expect, it } from 'vitest';
import { compareVersions } from './update.js';

describe('compareVersions', () => {
  it('orders by each numeric part', () => {
    expect(compareVersions('0.1.0', '0.1.0')).toBe(0);
    expect(compareVersions('0.1.0', '0.2.0')).toBe(-1);
    expect(compareVersions('0.10.0', '0.9.0')).toBe(1);
    expect(compareVersions('1.0.0', '0.99.99')).toBe(1);
  });

  it('treats missing parts as zero', () => {
    expect(compareVersions('1', '1.0.0')).toBe(0);
    expect(compareVersions('1.0', '1.0.1')).toBe(-1);
  });

  it('gives up on non-numeric versions instead of guessing', () => {
    expect(compareVersions('1.0.0-beta', '1.0.0')).toBe(0);
  });
});
