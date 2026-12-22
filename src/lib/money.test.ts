import { describe, expect, it } from 'vitest';
import { formatGhs, parseGhsToPesewas } from './money';

describe('formatGhs', () => {
  it('formats zero pesewas', () => {
    expect(formatGhs(0)).toBe('GHS 0.00');
  });

  it('formats positive pesewas with thousands separator', () => {
    expect(formatGhs(125050)).toBe('GHS 1,250.50');
    expect(formatGhs(5)).toBe('GHS 0.05');
  });

  it('formats negative pesewas cleanly', () => {
    expect(formatGhs(-1250)).toBe('-GHS 12.50');
  });

  it('throws on non-integer pesewas', () => {
    expect(() => formatGhs(12.5)).toThrow();
  });
});

describe('parseGhsToPesewas', () => {
  it('parses valid GHS strings without float drift', () => {
    expect(parseGhsToPesewas('19.99')).toBe(1999);
    expect(parseGhsToPesewas('1,250.50')).toBe(125050);
    expect(parseGhsToPesewas('50')).toBe(5000);
    expect(parseGhsToPesewas('19.9')).toBe(1990);
    expect(parseGhsToPesewas('0.05')).toBe(5);
  });

  it('returns null for invalid, negative, or >2 decimal inputs', () => {
    expect(parseGhsToPesewas('')).toBeNull();
    expect(parseGhsToPesewas('   ')).toBeNull();
    expect(parseGhsToPesewas('abc')).toBeNull();
    expect(parseGhsToPesewas('-5')).toBeNull();
    expect(parseGhsToPesewas('10.123')).toBeNull();
    expect(parseGhsToPesewas('10.1.2')).toBeNull();
  });
});

describe('parseGhsToPesewas comma handling', () => {
  it('rejects commas that are not thousands separators', () => {
    expect(parseGhsToPesewas('12,50')).toBeNull();
    expect(parseGhsToPesewas('1,2,3')).toBeNull();
    expect(parseGhsToPesewas(',5')).toBeNull();
    expect(parseGhsToPesewas('1,000,000')).toBe(100000000);
  });
});
