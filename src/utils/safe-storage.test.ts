import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { safeJsonParse, safeLocalGet, safeLocalSet } from './safe-storage';

describe('safeJsonParse', () => {
  it('parses valid JSON', () => {
    expect(safeJsonParse('{"a":1}', null)).toEqual({ a: 1 });
  });

  it('returns fallback on invalid JSON and warns', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(safeJsonParse('not json', 'fallback')).toBe('fallback');
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });
});

describe('safeLocalGet', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns stored value', () => {
    localStorage.setItem('test-key', 'hello');
    expect(safeLocalGet('test-key')).toBe('hello');
  });

  it('returns null for missing key', () => {
    expect(safeLocalGet('missing')).toBeNull();
  });

  it('returns null and warns on error', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('fail'); });
    expect(safeLocalGet('key')).toBeNull();
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });
});

describe('safeLocalSet', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('writes JSON to localStorage', () => {
    safeLocalSet('key', { x: 1 });
    expect(localStorage.getItem('key')).toBe('{"x":1}');
  });

  it('warns on write failure', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    safeLocalSet('key', 'val');
    expect(spy).toHaveBeenCalledOnce();
    spy.mockRestore();
  });
});
