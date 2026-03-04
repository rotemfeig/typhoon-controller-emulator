import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useControllerConfig from './useControllerConfig';
import type { PositionConfig } from '../types';

const STORAGE_KEY = 'test-config-key';
const DEFAULTS: PositionConfig = {
  btnA: { top: 10, left: 20, size: 5, rotate: 0 },
  btnB: { top: 30, left: 40, size: 8, rotate: 0 },
};

describe('useControllerConfig', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns defaults when no saved config', () => {
    const { result } = renderHook(() => useControllerConfig(STORAGE_KEY, DEFAULTS));
    expect(result.current[0]).toEqual(DEFAULTS);
  });

  it('loads and merges saved config', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      btnA: { top: 50, left: 60 },
    }));
    const { result } = renderHook(() => useControllerConfig(STORAGE_KEY, DEFAULTS));
    expect(result.current[0].btnA.top).toBe(50);
    expect(result.current[0].btnA.left).toBe(60);
    expect(result.current[0].btnA.size).toBe(5); // merged from defaults
    expect(result.current[0].btnB).toEqual(DEFAULTS.btnB); // untouched
  });

  it('persists changes to localStorage', () => {
    const { result } = renderHook(() => useControllerConfig(STORAGE_KEY, DEFAULTS));

    act(() => {
      result.current[1]((prev) => ({
        ...prev,
        btnA: { ...prev.btnA, top: 99 },
      }));
    });

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.btnA.top).toBe(99);
  });

  it('ignores corrupt saved data and falls back to defaults', () => {
    localStorage.setItem(STORAGE_KEY, 'not-json');
    const { result } = renderHook(() => useControllerConfig(STORAGE_KEY, DEFAULTS));
    expect(result.current[0]).toEqual(DEFAULTS);
  });
});
