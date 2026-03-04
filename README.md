# Typhoon Controller Emulator

A desktop overlay application that emulates hardware controllers for Unreal Engine projects. Click on-screen buttons to simulate keyboard input in any focused application — the overlay stays on top and never steals focus.

Built with React, Electron, and [nut-tree/nut-js](https://github.com/nut-tree/nut-js) for OS-level key simulation.

## Features

- **Always-on-top overlay** — sits above your game/application without stealing focus
- **OS-level key simulation** — button clicks trigger real keyboard input via nut-js, works in any application
- **Bidirectional binding** — press a keyboard key to activate the on-screen button, or click the button to simulate the key
- **Three controller modules** — Pop, Left, and Right controllers, each independently positionable and scalable
- **Edit Layout mode** — drag controllers and buttons, scroll to resize, snap-to-grid alignment guides
- **Configurable keybinds** — assign any key to any button with press or release trigger modes
- **Controller visibility** — show/hide individual controllers from the settings panel
- **Layout Data editor** — view and edit all positions, sizes, and keybinds directly from settings
- **Persistent configuration** — all layout, keybinds, and visibility settings are saved to localStorage
- **System tray** — minimize to tray, show/hide, quit from context menu
- **Portable exe** — single-file Windows executable, no installation required

## Quick Start

### Download

Grab the latest `Typhoon Controller 1.0.0.exe` from the [Releases](https://github.com/rotemfeig/typhoon-controller-emulator/releases) page. No installation needed — just run it.

### Development

```bash
# Install dependencies
npm install

# Run with Electron (full app with key simulation)
npm run electron

# Run UI only (browser, no key simulation)
npm run dev
```

### Build Portable Exe

```bash
npm run build:electron
```

The output will be in the `out/` directory.

## Usage

1. **Launch the app** — the overlay window appears on top of everything
2. **Open Settings** (gear icon) — the window becomes focusable so you can interact with it
3. **Keyboard tab** — click a keybind slot, then press the key you want to assign
4. **Edit Layout** — drag controllers to reposition, scroll to resize
5. **Close Settings** — the window becomes unfocusable again, ready for use as an overlay
6. **Click controller buttons** — the assigned key is simulated as OS-level input in whatever app has focus

## Architecture

```
├── electron/          # Electron main process + preload
├── server/            # WebSocket key server (nut-js keyboard simulation)
├── src/
│   ├── components/    # React controller and UI components
│   ├── hooks/         # useKeyServer, useKeybindListener
│   ├── App.jsx        # Main app with layout, drag, keybind logic
│   └── main.jsx       # Entry point
├── public/            # Controller images
├── build/             # App icon
└── scripts/           # Icon processing utilities
```

## Tech Stack

- **Frontend**: React 18, Vite
- **Desktop**: Electron (unfocusable always-on-top overlay)
- **Key Simulation**: @nut-tree-fork/nut-js via WebSocket server
- **Build**: electron-builder (portable Windows exe)

## License

Private project.
