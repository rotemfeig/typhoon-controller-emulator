<p align="center">
  <img src="build/icon.png" alt="Typhoon Controller" width="140" />
</p>

<h1 align="center">
  Typhoon Controller Emulator
</h1>

<p align="center">
  <strong>A desktop overlay that emulates hardware controllers for Unreal Engine projects.</strong><br/>
  Click on-screen buttons to send real keyboard scan codes — the overlay stays on top and <em>never</em> steals focus.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.4.0-ff3c3c?style=for-the-badge&labelColor=0a0a1a" alt="Version" />
  <img src="https://img.shields.io/badge/platform-Windows-0078d4?style=for-the-badge&logo=windows&logoColor=white&labelColor=0a0a1a" alt="Platform" />
  <img src="https://img.shields.io/badge/license-Private-555?style=for-the-badge&labelColor=0a0a1a" alt="License" />
  <img src="https://img.shields.io/badge/Unreal%20Engine-compatible-0E1128?style=for-the-badge&logo=unrealengine&logoColor=white&labelColor=0a0a1a" alt="UE Compatible" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React_18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Electron_40-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/Vite_6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Node.js_20+-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/koffi-FFI-FF6B6B?style=flat-square" alt="koffi" />
  <img src="https://img.shields.io/badge/WebSocket-ws-010101?style=flat-square&logo=socketdotio&logoColor=white" alt="WebSocket" />
</p>

---

## Highlights

<table>
<tr>
<td width="50%">

### :joystick: Full Controller Suite
Three independent controller modules — **Pop**, **Left**, and **Right** — each with joystick, 3-way levers, drag lever, toggle switch, D-pad, action buttons, and triggers.

</td>
<td width="50%">

### :dart: Hardware Scan Codes
Sends **Windows `SendInput` with `KEYEVENTF_SCANCODE`** via `koffi` FFI — compatible with Raw Input / DirectInput apps like **Unreal Engine**.

</td>
</tr>
<tr>
<td>

### :eyes: Non-Intrusive Overlay
Always-on-top, **unfocusable** Electron window — never steals focus from your game or editor. Minimize to system tray when not needed.

</td>
<td>

### :wrench: Fully Configurable
Drag to reposition, scroll to resize, snap-to-grid guides. Assign any key to any button. Export/import layout as JSON.

</td>
</tr>
<tr>
<td>

### :zap: Low Latency Input
Synchronous native `SendInput` calls with 5 ms repeat interval. No async overhead, no virtual key translation — direct scan code injection.

</td>
<td>

### :package: Portable Exe
Single-file Windows executable via `electron-builder`. No installation, no runtime dependencies — just download and run.

</td>
</tr>
</table>

---

## Quick Start

### Download

Grab the latest portable `.exe` from the [**Releases**](https://github.com/rotemfeig/typhoon-controller-emulator/releases) page — no installation needed.

### Development

```bash
# Install dependencies
npm install

# Full Electron app with key simulation
npm run electron

# UI only in browser (no key simulation)
npm run dev

# Run tests
npx vitest run
```

### Build Portable Exe

```bash
npm run build:electron
# → Output in out/
```

---

## Usage

| Step | Action |
|:----:|--------|
| **1** | Launch the app — the overlay appears on top of everything |
| **2** | Click the **gear icon** to open Settings (window becomes focusable) |
| **3** | **Keybinds tab** — click a key slot, press the desired key |
| **4** | **Edit Layout** — drag controllers, scroll to resize, Shift for fine control |
| **5** | Close Settings — window returns to unfocusable overlay mode |
| **6** | Click controller buttons to send keyboard input to the focused app |
| **7** | **F12** — toggle developer tools |

---

## Architecture

```
typhoon-controller-emulator/
├── electron/                    # Electron main process
│   ├── main.cjs                 # Window creation, tray, IPC, screen-aware sizing
│   └── preload.cjs              # Context bridge API
├── server/                      # Key simulation backend
│   ├── key-server.js            # Standalone dev server (ESM)
│   ├── key-server-embedded.cjs  # Embedded server for packaged app (CJS)
│   ├── win-input.cjs            # koffi FFI wrapper → SendInput with scan codes
│   └── scan-codes.cjs           # Browser key name → Windows scan code map
├── src/
│   ├── components/
│   │   ├── PopController.tsx    # Pop controller (joystick, levers, toggle, buttons)
│   │   ├── Controller.tsx       # Right controller (D-pad, push, action, trigger)
│   │   ├── LeftController.tsx   # Left controller (middle, trigger)
│   │   ├── ControllerButton.tsx # Shared button component
│   │   ├── SettingsPanel.tsx    # Settings: keybinds, layout, data tabs
│   │   └── StatusPanel.tsx      # Live button status indicators
│   ├── hooks/
│   │   ├── useKeyServer.ts      # WebSocket connection management
│   │   ├── useKeybindListener.ts# Keyboard → button bridge
│   │   ├── useButtonHandlers.ts # Press/release handler factory
│   │   ├── useControllerConfig.ts # Layout persistence
│   │   └── useControllerDrag.ts # Drag & resize logic
│   ├── utils/
│   │   ├── snap.ts              # Snap-to-grid alignment
│   │   ├── safe-storage.ts      # localStorage wrapper
│   │   └── client-pos.ts        # Position utilities
│   ├── types.ts                 # Shared TypeScript interfaces
│   ├── constants.ts             # App-wide constants
│   ├── App.tsx                  # Root: layout, drag, snapping, keybind logic
│   └── main.tsx                 # React entry point
├── public/                      # Controller reference images
├── build/                       # App icon assets
└── scripts/                     # Icon processing utilities
```

---

## Built With

| Category | Technology | Role |
|----------|-----------|------|
| **UI Framework** | [React 18](https://react.dev/) | Functional components, hooks, custom hooks |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | Full type safety across components, hooks, and utilities |
| **Desktop Shell** | [Electron 40](https://www.electronjs.org/) | Unfocusable always-on-top overlay, tray, IPC |
| **Bundler** | [Vite 6](https://vite.dev/) | Dev server with HMR, optimized production builds |
| **Testing** | [Vitest](https://vitest.dev/) | Unit tests for hooks, utilities, and server logic |
| **Key Simulation** | [koffi](https://koffi.dev/) | FFI calls to `user32.dll` `SendInput` with hardware scan codes |
| **Networking** | [ws](https://github.com/websockets/ws) | Low-latency WebSocket bridge between UI and key server |
| **Packaging** | [electron-builder](https://www.electron.build/) | Single portable `.exe`, no installation |
| **Image Processing** | [Sharp](https://sharp.pixelplumbing.com/) | Multi-resolution icon generation |

---

## What's New in v1.4

### :rocket: Hardware Scan Code Input
Replaced `nut-js` virtual key codes with direct **Windows `SendInput` API** calls using `KEYEVENTF_SCANCODE` via the `koffi` FFI library. Input now registers correctly in **Unreal Engine** and other Raw Input / DirectInput applications.

### :bug: Bug Fixes
- **Touch double-fire** — toggle switches no longer fire twice on touch devices
- **Lever state ordering** — PopLever button up/down events now fire in the correct sequence
- **Log ID collisions** — status panel entries use incrementing IDs instead of `Date.now()`
- **Stuck keybinds** — keyboard listener releases all held buttons on cleanup
- **Copied state** — "Copied!" indicator in settings now auto-resets after 2 seconds

### :art: Config Mode Alignment
Fixed `box-sizing` on config mode overlays so dashed borders don't shift button positions by 4px.

### :arrows_counterclockwise: Responsive Layout
- Controllers scale with both viewport width **and** height (`min(vw, vh)` clamping)
- Status panel no longer overlaps controllers on small screens
- Electron window clamps to screen work area on launch
- Flex containers properly shrink with `min-height: 0`

### :page_facing_up: TypeScript Migration
Full codebase migrated from `.jsx`/`.js` to `.tsx`/`.ts` with strict type checking.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite + key server (browser mode) |
| `npm run dev:ui` | Vite only (no key simulation) |
| `npm run dev:keys` | Key server only |
| `npm run electron` | Full Electron app with all services |
| `npm run build` | Production build (web assets) |
| `npm run build:electron` | Build portable Windows exe |
| `npx vitest run` | Run all unit tests |
| `npx tsc --noEmit` | Type-check without emitting |

---

## License

Private project.
