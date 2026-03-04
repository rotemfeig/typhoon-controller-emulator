const { WebSocketServer } = require('ws');
const { resolveKey, pressKey, releaseKey } = require('./win-input.cjs');

const PORT = 9876;

let wss = null;

function start() {
  if (wss) return;

  wss = new WebSocketServer({ port: PORT });

  wss.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[key-server] port ${PORT} already in use`);
    } else {
      console.error('[key-server] server error:', err);
    }
  });

  wss.on('listening', () => {
    console.log(`[key-server] listening on ws://localhost:${PORT}`);
  });

  const REPEAT_INTERVAL_MS = 5;

  wss.on('connection', (ws) => {
    console.log('[key-server] client connected');

    const heldKeys = new Map();     // browserKey → { scan, extended }
    const repeatingKeys = new Map(); // browserKey → timeoutId

    function stopRepeat(browserKey) {
      const id = repeatingKeys.get(browserKey);
      if (id != null) {
        clearTimeout(id);
        repeatingKeys.delete(browserKey);
      }
    }

    function stopAllRepeats() {
      for (const [, id] of repeatingKeys) clearTimeout(id);
      repeatingKeys.clear();
    }

    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (msg.type === 'ping') return;

      const key = resolveKey(msg.key);
      if (key === null) {
        console.warn(`[key-server] unmapped key: "${msg.key}"`);
        return;
      }

      try {
        if (msg.type === 'keydown') {
          if (!heldKeys.has(msg.key)) {
            heldKeys.set(msg.key, key);
            pressKey(key);
          }
        } else if (msg.type === 'keyup') {
          if (heldKeys.has(msg.key)) {
            heldKeys.delete(msg.key);
            releaseKey(key);
          }
        } else if (msg.type === 'repeat_start') {
          if (repeatingKeys.has(msg.key)) return;
          heldKeys.set(msg.key, key);
          pressKey(key);
          const bk = msg.key;
          const tap = () => {
            if (!repeatingKeys.has(bk)) return;
            try {
              releaseKey(key);
              pressKey(key);
            } catch (e) {
              console.error('[key-server] repeat error:', e.message);
            }
            if (repeatingKeys.has(bk)) {
              repeatingKeys.set(bk, setTimeout(tap, REPEAT_INTERVAL_MS));
            }
          };
          repeatingKeys.set(bk, setTimeout(tap, REPEAT_INTERVAL_MS));
        } else if (msg.type === 'repeat_stop') {
          stopRepeat(msg.key);
          if (heldKeys.has(msg.key)) {
            heldKeys.delete(msg.key);
            releaseKey(key);
          }
        }
      } catch (err) {
        console.error('[key-server] keyboard error:', err.message);
      }
    });

    ws.on('close', () => {
      stopAllRepeats();
      console.log(`[key-server] client disconnected — releasing ${heldKeys.size} held keys`);
      for (const [, k] of heldKeys) {
        try { releaseKey(k); } catch { /* ignore */ }
      }
      heldKeys.clear();
    });
  });
}

function stop() {
  if (!wss) return;
  for (const client of wss.clients) {
    client.close();
  }
  wss.close();
  wss = null;
  console.log('[key-server] stopped');
}

module.exports = { start, stop };
