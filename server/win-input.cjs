// Windows SendInput wrapper using koffi FFI
// Sends keyboard input with KEYEVENTF_SCANCODE so Unreal Engine (Raw Input / DirectInput) picks it up

const koffi = require('koffi');
const { SCAN_CODES } = require('./scan-codes.cjs');

const user32 = koffi.load('user32.dll');

// --- Constants ---
const INPUT_KEYBOARD = 1;
const KEYEVENTF_SCANCODE    = 0x0008;
const KEYEVENTF_KEYUP       = 0x0002;
const KEYEVENTF_EXTENDEDKEY = 0x0001;

// --- Struct definitions ---
// KEYBDINPUT: 16 bytes
const KEYBDINPUT = koffi.struct('KEYBDINPUT', {
  wVk:         'uint16',   // virtual-key code (0 when using scan codes)
  wScan:       'uint16',   // hardware scan code
  dwFlags:     'uint32',   // flags (SCANCODE, KEYUP, EXTENDEDKEY)
  time:        'uint32',   // timestamp (0 = system fills it)
  dwExtraInfo: 'uintptr',  // extra info
});

// INPUT struct: type (4 bytes) + union (padded to largest member)
// On x64 Windows, sizeof(INPUT) = 40 bytes. The union starts at offset 8 (due to alignment).
// We model the union as the KEYBDINPUT followed by padding.
const INPUT = koffi.struct('INPUT', {
  type:    'uint32',
  padding: 'uint32',    // alignment padding on x64
  ki:      KEYBDINPUT,
  _pad:    koffi.array('uint8', 8),  // pad to cover MOUSEINPUT size
});

// --- SendInput function ---
const SendInput = user32.func('uint32 __stdcall SendInput(uint32 nInputs, INPUT *pInputs, int cbSize)');

const INPUT_SIZE = koffi.sizeof(INPUT);

// --- Helpers ---
function makeKeyInput(scanCode, extended, keyUp) {
  let flags = KEYEVENTF_SCANCODE;
  if (extended) flags |= KEYEVENTF_EXTENDEDKEY;
  if (keyUp)    flags |= KEYEVENTF_KEYUP;

  return {
    type: INPUT_KEYBOARD,
    padding: 0,
    ki: {
      wVk: 0,
      wScan: scanCode,
      dwFlags: flags,
      time: 0,
      dwExtraInfo: 0,
    },
    _pad: [0, 0, 0, 0, 0, 0, 0, 0],
  };
}

function resolveKey(browserKey) {
  if (!browserKey) return null;
  return SCAN_CODES[browserKey.toLowerCase()] ?? null;
}

function pressKey(key) {
  const input = makeKeyInput(key.scan, !!key.extended, false);
  SendInput(1, [input], INPUT_SIZE);
}

function releaseKey(key) {
  const input = makeKeyInput(key.scan, !!key.extended, true);
  SendInput(1, [input], INPUT_SIZE);
}

module.exports = { resolveKey, pressKey, releaseKey };
