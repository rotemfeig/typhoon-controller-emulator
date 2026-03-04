import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useKeyServer from './useKeyServer';

class MockWebSocket {
  static OPEN = 1;
  static CONNECTING = 0;
  static CLOSED = 3;
  static CLOSING = 2;
  static instances: MockWebSocket[] = [];

  url: string;
  readyState: number;
  onopen: (() => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  send: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;

  constructor(url: string) {
    this.url = url;
    this.readyState = MockWebSocket.CONNECTING;
    this.onopen = null;
    this.onclose = null;
    this.onerror = null;
    this.send = vi.fn();
    this.close = vi.fn(() => {
      this.readyState = MockWebSocket.CLOSED;
      if (this.onclose) this.onclose();
    });
    MockWebSocket.instances.push(this);
  }

  simulateOpen() {
    this.readyState = MockWebSocket.OPEN;
    if (this.onopen) this.onopen();
  }

  simulateClose() {
    this.readyState = MockWebSocket.CLOSED;
    if (this.onclose) this.onclose();
  }

  simulateError() {
    if (this.onerror) this.onerror();
  }
}

describe('useKeyServer', () => {
  beforeEach(() => {
    MockWebSocket.instances = [];
    vi.useFakeTimers();
    globalThis.WebSocket = MockWebSocket as unknown as typeof WebSocket;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('starts disconnected then connects', () => {
    const { result } = renderHook(() => useKeyServer());
    expect(result.current.connected).toBe(false);

    act(() => {
      MockWebSocket.instances[0].simulateOpen();
    });
    expect(result.current.connected).toBe(true);
  });

  it('reconnects after close', () => {
    const { result } = renderHook(() => useKeyServer());
    const ws = MockWebSocket.instances[0];

    act(() => {
      ws.simulateOpen();
    });
    expect(result.current.connected).toBe(true);

    act(() => {
      ws.simulateClose();
    });
    expect(result.current.connected).toBe(false);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(MockWebSocket.instances.length).toBe(2);
  });

  it('sendKey sends JSON when connected', () => {
    const { result } = renderHook(() => useKeyServer());
    const ws = MockWebSocket.instances[0];

    act(() => {
      ws.simulateOpen();
    });

    act(() => {
      result.current.sendKey('keydown', 'a');
    });
    expect(ws.send).toHaveBeenCalledWith(JSON.stringify({ type: 'keydown', key: 'a' }));
  });

  it('sendKey is no-op when disconnected', () => {
    const { result } = renderHook(() => useKeyServer());

    act(() => {
      result.current.sendKey('keydown', 'a');
    });
    expect(MockWebSocket.instances[0].send).not.toHaveBeenCalled();
  });

  it('cleans up on unmount', () => {
    const { unmount } = renderHook(() => useKeyServer());
    const ws = MockWebSocket.instances[0];

    act(() => {
      ws.simulateOpen();
    });

    unmount();
    expect(ws.close).toHaveBeenCalled();
  });
});
