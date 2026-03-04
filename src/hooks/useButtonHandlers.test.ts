import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useButtonHandlers from './useButtonHandlers';

const fakeEvent = { preventDefault: vi.fn() };

describe('useButtonHandlers', () => {
  it('calls onButtonDown on first press', () => {
    const down = vi.fn();
    const up = vi.fn();
    const { result } = renderHook(() => useButtonHandlers('btn-a', down, up, false));

    act(() => result.current.onMouseDown(fakeEvent));
    expect(down).toHaveBeenCalledWith('btn-a');
  });

  it('calls onButtonUp on release', () => {
    const down = vi.fn();
    const up = vi.fn();
    const { result } = renderHook(() => useButtonHandlers('btn-a', down, up, false));

    act(() => result.current.onMouseDown(fakeEvent));
    act(() => result.current.onMouseUp(fakeEvent));
    expect(up).toHaveBeenCalledWith('btn-a');
  });

  it('does not double-fire on repeated presses', () => {
    const down = vi.fn();
    const up = vi.fn();
    const { result } = renderHook(() => useButtonHandlers('btn-a', down, up, false));

    act(() => result.current.onMouseDown(fakeEvent));
    act(() => result.current.onMouseDown(fakeEvent));
    expect(down).toHaveBeenCalledTimes(1);
  });

  it('does nothing when disabled', () => {
    const down = vi.fn();
    const up = vi.fn();
    const { result } = renderHook(() => useButtonHandlers('btn-a', down, up, true));

    act(() => result.current.onMouseDown(fakeEvent));
    expect(down).not.toHaveBeenCalled();
  });

  it('fires up on mouse leave (drag-out protection)', () => {
    const down = vi.fn();
    const up = vi.fn();
    const { result } = renderHook(() => useButtonHandlers('btn-a', down, up, false));

    act(() => result.current.onMouseDown(fakeEvent));
    act(() => result.current.onMouseLeave(fakeEvent));
    expect(up).toHaveBeenCalledWith('btn-a');
  });
});
