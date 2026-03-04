import { keyboard, Key } from '@nut-tree-fork/nut-js';
import { WebSocketServer } from 'ws';

const PORT = 9876;

keyboard.config.autoDelayMs = 0;

const BROWSER_TO_NUT = {
  a: Key.A, b: Key.B, c: Key.C, d: Key.D, e: Key.E,
  f: Key.F, g: Key.G, h: Key.H, i: Key.I, j: Key.J,
  k: Key.K, l: Key.L, m: Key.M, n: Key.N, o: Key.O,
  p: Key.P, q: Key.Q, r: Key.R, s: Key.S, t: Key.T,
  u: Key.U, v: Key.V, w: Key.W, x: Key.X, y: Key.Y,
  z: Key.Z,
  '0': Key.Num0, '1': Key.Num1, '2': Key.Num2, '3': Key.Num3,
  '4': Key.Num4, '5': Key.Num5, '6': Key.Num6, '7': Key.Num7,
  '8': Key.Num8, '9': Key.Num9,
  ' ': Key.Space,
  enter: Key.Return,
  tab: Key.Tab,
  escape: Key.Escape,
  backspace: Key.Backspace,
  delete: Key.Delete,
  arrowup: Key.Up,
  arrowdown: Key.Down,
  arrowleft: Key.Left,
  arrowright: Key.Right,
  shift: Key.LeftShift,
  control: Key.LeftControl,
  alt: Key.LeftAlt,
  meta: Key.LeftSuper,
  capslock: Key.CapsLock,
  f1: Key.F1, f2: Key.F2, f3: Key.F3, f4: Key.F4,
  f5: Key.F5, f6: Key.F6, f7: Key.F7, f8: Key.F8,
  f9: Key.F9, f10: Key.F10, f11: Key.F11, f12: Key.F12,
  home: Key.Home, end: Key.End,
  pageup: Key.PageUp, pagedown: Key.PageDown,
  insert: Key.Insert,
  '-': Key.Minus, '=': Key.Equal,
  '[': Key.LeftBracket, ']': Key.RightBracket,
  '\\': Key.Backslash, ';': Key.Semicolon,
  "'": Key.Quote, ',': Key.Comma, '.': Key.Period,
  '/': Key.Slash, '`': Key.Grave,
};

function resolveKey(browserKey) {
  if (!browserKey) return null;
  return BROWSER_TO_NUT[browserKey.toLowerCase()] ?? null;
}

const wss = new WebSocketServer({ port: PORT });

wss.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[key-server] port ${PORT} is already in use — is another instance running?`);
    process.exit(1);
  }
  console.error('[key-server] server error:', err);
});

wss.on('listening', () => {
  console.log(`[key-server] listening on ws://localhost:${PORT}`);
});

const REPEAT_INTERVAL_MS = 30;

wss.on('connection', (ws) => {
  console.log('[key-server] client connected');

  const heldKeys = new Set();
  const repeatingKeys = new Map();

  function stopRepeat(browserKey) {
    const id = repeatingKeys.get(browserKey);
    if (id != null) {
      clearInterval(id);
      repeatingKeys.delete(browserKey);
    }
  }

  function stopAllRepeats() {
    for (const [, id] of repeatingKeys) clearInterval(id);
    repeatingKeys.clear();
  }

  ws.on('message', async (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'ping') return;

    const nutKey = resolveKey(msg.key);
    if (nutKey === null) {
      console.warn(`[key-server] unmapped key: "${msg.key}"`);
      return;
    }

    try {
      if (msg.type === 'keydown') {
        if (!heldKeys.has(nutKey)) {
          heldKeys.add(nutKey);
          await keyboard.pressKey(nutKey);
        }
      } else if (msg.type === 'keyup') {
        if (heldKeys.has(nutKey)) {
          heldKeys.delete(nutKey);
          await keyboard.releaseKey(nutKey);
        }
      } else if (msg.type === 'repeat_start') {
        if (repeatingKeys.has(msg.key)) return;
        heldKeys.add(nutKey);
        await keyboard.pressKey(nutKey);
        repeatingKeys.set(msg.key, setInterval(async () => {
          try {
            await keyboard.releaseKey(nutKey);
            await keyboard.pressKey(nutKey);
          } catch { /* ignore */ }
        }, REPEAT_INTERVAL_MS));
      } else if (msg.type === 'repeat_stop') {
        stopRepeat(msg.key);
        if (heldKeys.has(nutKey)) {
          heldKeys.delete(nutKey);
          await keyboard.releaseKey(nutKey);
        }
      }
    } catch (err) {
      console.error(`[key-server] keyboard error:`, err.message);
    }
  });

  ws.on('close', async () => {
    stopAllRepeats();
    console.log(`[key-server] client disconnected — releasing ${heldKeys.size} held keys`);
    for (const k of heldKeys) {
      try { await keyboard.releaseKey(k); } catch { /* ignore */ }
    }
    heldKeys.clear();
  });
});

async function releaseAllKeys() {
  for (const client of wss.clients) {
    client.close();
  }
}

process.on('SIGINT', async () => {
  await releaseAllKeys();
  wss.close();
  process.exit(0);
});
