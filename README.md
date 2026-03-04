<p align="center">
  <img src="build/icon.png" alt="Typhoon Controller" width="120" />
</p>

<h1 align="center">Typhoon Controller Emulator</h1>

<p align="center">
  A desktop overlay that emulates hardware controllers for Unreal Engine projects.<br/>
  Click on-screen buttons to simulate real keyboard input — the overlay stays on top and never steals focus.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.3.0-blue?style=flat-square" alt="Version" />
  <img src="https://img.shields.io/badge/platform-Windows-0078d4?style=flat-square&logo=windows" alt="Platform" />
  <img src="https://img.shields.io/badge/license-Private-gray?style=flat-square" alt="License" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/Electron-40-47848F?style=for-the-badge&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/WebSocket-ws-010101?style=for-the-badge&logo=socketdotio&logoColor=white" alt="WebSocket" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/nut--js-keyboard%20simulation-FF6B6B?style=for-the-badge" alt="nut-js" />
  <img src="https://img.shields.io/badge/electron--builder-portable%20exe-1B1F23?style=for-the-badge&logo=electron&logoColor=white" alt="electron-builder" />
  <img src="https://img.shields.io/badge/Sharp-image%20processing-99CC00?style=for-the-badge" alt="Sharp" />
</p>

---

## Features

- **Always-on-top overlay** — sits above your game/application without stealing focus
- **OS-level key simulation** — button presses trigger real keyboard input via nut-js, works in any application
- **Multiple controller modules** — Pop, Left, and Right controllers, each independently positionable and scalable
- **Interactive components** — joystick, 3-way momentary levers, drag lever, toggle switch, D-pad, and buttons
- **Continuous input** — joystick and drag lever hold keys down for smooth game engine integration
- **Edit Layout mode** — drag controllers and buttons, scroll to resize, snap-to-grid alignment guides
- **Configurable keybinds** — assign any key to any button from the organized per-controller settings panel
- **Controller visibility** — show/hide individual controllers from settings
- **Layout Data editor** — view and export all positions, sizes, and keybinds as JSON
- **Persistent configuration** — all settings saved to localStorage and restored on launch
- **System tray** — minimize to tray, show/hide, quit from context menu
- **Portable exe** — single-file Windows executable, no installation required

---

## Quick Start

### Download

Grab the latest portable `.exe` from the [Releases](https://github.com/rotemfeig/typhoon-controller-emulator/releases) page. No installation needed — just run it.

### Development

```bash
# Install dependencies
npm install

# Run with Electron (full app with key simulation)
npm run electron

# Run UI only in browser (no key simulation)
npm run dev
```

### Build Portable Exe

```bash
npm run build:electron
```

Output goes to the `out/` directory.

---

## Usage

1. **Launch the app** — the overlay window appears on top of everything
2. **Open Settings** (gear icon) — the window becomes focusable so you can interact
3. **Keybinds tab** — click a key slot, press the key you want to assign
4. **Edit Layout** — drag controllers to reposition, scroll to resize, hold Shift for fine control
5. **Close Settings** — the window returns to unfocusable overlay mode
6. **Use the controllers** — click buttons to simulate keyboard input in whatever app has focus
7. **Press F12** — opens developer tools for debugging

---

## Architecture

```
typhoon-controller-emulator/
├── electron/              # Electron main process, preload, tray
│   ├── main.cjs           # Window creation, tray, IPC
│   └── preload.cjs        # Context bridge API
├── server/                # WebSocket key simulation server
│   ├── key-server.js      # Standalone dev server
│   └── key-server-embedded.cjs  # Embedded server for packaged app
├── src/
│   ├── components/
│   │   ├── PopController.jsx/css    # Pop controller (joystick, levers, drag, toggle, buttons)
│   │   ├── Controller.jsx/css       # Left controller (D-pad, push, action, trigger)
│   │   ├── LeftController.jsx/css   # Right controller (middle, trigger)
│   │   ├── SettingsPanel.jsx/css    # Settings with keybinds, layout, data tabs
│   │   └── StatusPanel.jsx/css      # Active button status indicators
│   ├── hooks/
│   │   ├── useKeyServer.js          # WebSocket connection management
│   │   └── useKeybindListener.js    # Keyboard-to-button bridge
│   ├── App.jsx            # Main app: layout, drag, snapping, keybind logic
│   └── main.jsx           # React entry point
├── public/                # Controller reference images
├── build/                 # App icon assets
└── scripts/               # Icon processing utilities
```

---

## Built With

### Core Technologies

- **[React 18](https://react.dev/)** — Component-based UI built entirely with functional components, hooks (`useState`, `useRef`, `useCallback`, `useEffect`), and custom hooks for WebSocket and keybind management
- **[Electron 40](https://www.electronjs.org/)** — Desktop shell providing an unfocusable, always-on-top, transparent overlay window with system tray integration and IPC communication
- **[Vite 6](https://vite.dev/)** — Lightning-fast dev server with HMR and optimized production builds
- **[Node.js](https://nodejs.org/)** — Server runtime powering the key simulation backend

### Key Libraries

- **[@nut-tree-fork/nut-js](https://github.com/nut-tree/nut-js)** — Native OS-level keyboard simulation via `pressKey`/`releaseKey`, enabling real key input that works in any focused application including Unreal Engine
- **[ws](https://github.com/websockets/ws)** — WebSocket server bridging the React frontend to the Node.js key server for real-time, low-latency key event transmission
- **[electron-builder](https://www.electron.build/)** — Packages the entire app into a single portable Windows `.exe` with no installation required
- **[Sharp](https://sharp.pixelplumbing.com/)** — High-performance image processing for generating multi-resolution app icons
- **[concurrently](https://github.com/open-cli-tools/concurrently)** — Orchestrates parallel dev processes (Vite, key server, Electron) in a single terminal
- **[React DOM](https://react.dev/)** — DOM rendering for the React component tree

### Frontend Stack

- **CSS3** — Hand-crafted 3D controller aesthetics using gradients, shadows, transforms, and animations for realistic button, joystick, lever, and toggle switch visuals
- **localStorage** — Persistent client-side storage for all layout positions, keybinds, and visibility settings

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite + key server (browser mode) |
| `npm run dev:ui` | Start Vite only (no key simulation) |
| `npm run dev:keys` | Start key server only |
| `npm run electron` | Full Electron app with all services |
| `npm run build` | Production build (web assets) |
| `npm run build:electron` | Build portable Windows exe |

---

## License

Private project.
