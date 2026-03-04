// Browser key name → Windows Set 1 scan code mapping
// Keys marked extended: true require KEYEVENTF_EXTENDEDKEY flag in SendInput

const SCAN_CODES = {
  // Letters (a-z)
  a: { scan: 0x1E }, b: { scan: 0x30 }, c: { scan: 0x2E }, d: { scan: 0x20 },
  e: { scan: 0x12 }, f: { scan: 0x21 }, g: { scan: 0x22 }, h: { scan: 0x23 },
  i: { scan: 0x17 }, j: { scan: 0x24 }, k: { scan: 0x25 }, l: { scan: 0x26 },
  m: { scan: 0x32 }, n: { scan: 0x31 }, o: { scan: 0x18 }, p: { scan: 0x19 },
  q: { scan: 0x10 }, r: { scan: 0x13 }, s: { scan: 0x1F }, t: { scan: 0x14 },
  u: { scan: 0x16 }, v: { scan: 0x2F }, w: { scan: 0x11 }, x: { scan: 0x2D },
  y: { scan: 0x15 }, z: { scan: 0x2C },

  // Numbers (0-9)
  '0': { scan: 0x0B }, '1': { scan: 0x02 }, '2': { scan: 0x03 }, '3': { scan: 0x04 },
  '4': { scan: 0x05 }, '5': { scan: 0x06 }, '6': { scan: 0x07 }, '7': { scan: 0x08 },
  '8': { scan: 0x09 }, '9': { scan: 0x0A },

  // Function keys
  f1:  { scan: 0x3B }, f2:  { scan: 0x3C }, f3:  { scan: 0x3D }, f4:  { scan: 0x3E },
  f5:  { scan: 0x3F }, f6:  { scan: 0x40 }, f7:  { scan: 0x41 }, f8:  { scan: 0x42 },
  f9:  { scan: 0x43 }, f10: { scan: 0x44 }, f11: { scan: 0x57 }, f12: { scan: 0x58 },

  // Modifiers
  shift:    { scan: 0x2A },  // Left Shift
  control:  { scan: 0x1D },  // Left Control
  alt:      { scan: 0x38 },  // Left Alt
  meta:     { scan: 0x5B, extended: true },  // Left Windows key
  capslock: { scan: 0x3A },

  // Whitespace / editing
  ' ':        { scan: 0x39 },  // Space
  enter:      { scan: 0x1C },
  tab:        { scan: 0x0F },
  escape:     { scan: 0x01 },
  backspace:  { scan: 0x0E },

  // Navigation (extended keys)
  arrowup:    { scan: 0x48, extended: true },
  arrowdown:  { scan: 0x50, extended: true },
  arrowleft:  { scan: 0x4B, extended: true },
  arrowright: { scan: 0x4D, extended: true },
  home:       { scan: 0x47, extended: true },
  end:        { scan: 0x4F, extended: true },
  pageup:     { scan: 0x49, extended: true },
  pagedown:   { scan: 0x51, extended: true },
  insert:     { scan: 0x52, extended: true },
  delete:     { scan: 0x53, extended: true },

  // Symbols
  '-':  { scan: 0x0C },  // Minus
  '=':  { scan: 0x0D },  // Equal
  '[':  { scan: 0x1A },  // Left bracket
  ']':  { scan: 0x1B },  // Right bracket
  '\\': { scan: 0x2B },  // Backslash
  ';':  { scan: 0x27 },  // Semicolon
  "'":  { scan: 0x28 },  // Quote
  ',':  { scan: 0x33 },  // Comma
  '.':  { scan: 0x34 },  // Period
  '/':  { scan: 0x35 },  // Slash
  '`':  { scan: 0x29 },  // Grave / backtick
};

module.exports = { SCAN_CODES };
