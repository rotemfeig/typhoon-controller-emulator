import { useState, useCallback, useRef, useEffect } from 'react';
import PopController from './components/PopController/PopController';
import Controller from './components/Controller/Controller';
import LeftController from './components/LeftController/LeftController';
import StatusPanel from './components/StatusPanel/StatusPanel';
import SettingsPanel from './components/SettingsPanel/SettingsPanel';
import useKeyServer from './hooks/useKeyServer';
import useKeybindListener from './hooks/useKeybindListener';
import { getClientPos } from './utils/client-pos';
import { safeLocalGet, safeLocalSet, safeJsonParse } from './utils/safe-storage';
import { STORAGE_KEY_LAYOUT, STORAGE_KEY_KEYBINDS, STORAGE_KEY_VISIBILITY } from './constants';
import type { KeybindMap, ControllerLayout, VisibilityConfig } from './types';
import './App.css';

interface LogEntry {
  id: number;
  time: number;
  action: string;
  button: string;
}

interface CtrlGuide {
  type: 'vertical' | 'horizontal';
  px: number;
}

interface DragState {
  key: string;
  startX: number;
  startY: number;
}

type LayoutMap = Record<string, ControllerLayout>;
type FrameRefs = Record<string, React.RefObject<HTMLDivElement | null>>;

const VISIBILITY_DEFAULTS: VisibilityConfig = { pop: true, left: true, right: true };

const DEFAULT_KEYBINDS: KeybindMap = {
  'r-trigger':   { key: 't', mode: 'press' },
  'p-joy-up':    { key: 'w', mode: 'press' },
  'p-joy-down':  { key: 's', mode: 'press' },
  'p-joy-left':  { key: 'a', mode: 'press' },
  'p-joy-right': { key: 'd', mode: 'press' },
  'p-drag-up':   { key: 'g', mode: 'press' },
  'p-drag-down': { key: 'h', mode: 'press' },
};

function readKeybinds(): KeybindMap {
  const raw = safeLocalGet(STORAGE_KEY_KEYBINDS);
  if (raw) {
    const parsed = safeJsonParse<Record<string, unknown> | null>(raw, null);
    if (parsed) {
      const out: KeybindMap = {};
      for (const [btn, val] of Object.entries(parsed)) {
        if (typeof val === 'string') out[btn] = { key: val, mode: 'press' };
        else if (val && typeof val === 'object' && 'key' in val) {
          const v = val as { key: string; mode?: string };
          out[btn] = { key: v.key, mode: (v.mode === 'release' ? 'release' : 'press') };
        }
      }
      return out;
    }
  }
  return { ...DEFAULT_KEYBINDS };
}

function loadVisibility(): VisibilityConfig {
  const saved = safeLocalGet(STORAGE_KEY_VISIBILITY);
  if (saved) {
    const parsed = safeJsonParse<Partial<VisibilityConfig> | null>(saved, null);
    if (parsed) return { ...VISIBILITY_DEFAULTS, ...parsed };
  }
  return { ...VISIBILITY_DEFAULTS };
}

function getLayoutDefaults(): LayoutMap {
  return {
    pop:   { x: -123, y: 54.99, scale: 0.73 },
    left:  { x: -37,  y: 27.57, scale: 1 },
    right: { x: 23,   y: 27.57, scale: 0.85 },
  };
}

const CTRL_SNAP_PX = 12;

function sanitize(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function sanitizeLayout(l: Record<string, Partial<ControllerLayout>> | null): LayoutMap {
  const d = getLayoutDefaults();
  const out: LayoutMap = {};
  for (const k of Object.keys(d)) {
    out[k] = {
      x: sanitize(l?.[k]?.x, d[k].x),
      y: sanitize(l?.[k]?.y, d[k].y),
      scale: sanitize(l?.[k]?.scale, d[k].scale),
    };
  }
  return out;
}

function loadLayout(): LayoutMap {
  const saved = safeLocalGet(STORAGE_KEY_LAYOUT);
  if (saved) {
    const parsed = safeJsonParse<Record<string, Partial<ControllerLayout>> | null>(saved, null);
    if (parsed) return sanitizeLayout(parsed);
  }
  return getLayoutDefaults();
}

function calcCtrlSnaps(
  dragKey: string,
  nextLayout: LayoutMap,
  frameRefs: FrameRefs,
  prevLayout: LayoutMap,
): { x: number; y: number; guides: CtrlGuide[] } {
  const allKeys = Object.keys(nextLayout);
  const otherKeys = allKeys.filter((k) => k !== dragKey);
  const dragEl = frameRefs[dragKey]?.current;
  if (!dragEl) return { x: nextLayout[dragKey].x, y: nextLayout[dragKey].y, guides: [] };

  const dRect = dragEl.getBoundingClientRect();
  const dx = nextLayout[dragKey].x - prevLayout[dragKey].x;
  const dy = nextLayout[dragKey].y - prevLayout[dragKey].y;
  const d = {
    left: dRect.left + dx, top: dRect.top + dy,
    right: dRect.right + dx, bottom: dRect.bottom + dy,
    width: dRect.width, height: dRect.height,
  };
  const dCx = d.left + d.width / 2;
  const dCy = d.top + d.height / 2;

  let bestX: { dist: number; guide: CtrlGuide } | null = null;
  let bestY: { dist: number; guide: CtrlGuide } | null = null;

  const tryX = (dist: number, guide: CtrlGuide) => {
    if (Math.abs(dist) < CTRL_SNAP_PX && (!bestX || Math.abs(dist) < Math.abs(bestX.dist)))
      bestX = { dist, guide };
  };
  const tryY = (dist: number, guide: CtrlGuide) => {
    if (Math.abs(dist) < CTRL_SNAP_PX && (!bestY || Math.abs(dist) < Math.abs(bestY.dist)))
      bestY = { dist, guide };
  };

  for (const otherKey of otherKeys) {
    const otherEl = frameRefs[otherKey]?.current;
    if (!otherEl) continue;
    const o = otherEl.getBoundingClientRect();
    const oCx = o.left + o.width / 2;
    const oCy = o.top + o.height / 2;

    tryX(dCx - oCx, { type: 'vertical', px: oCx });
    tryY(dCy - oCy, { type: 'horizontal', px: oCy });

    tryY(d.top - o.top, { type: 'horizontal', px: o.top });
    tryY(d.bottom - o.bottom, { type: 'horizontal', px: o.bottom });
    tryY(d.top - o.bottom, { type: 'horizontal', px: o.bottom });
    tryY(d.bottom - o.top, { type: 'horizontal', px: o.top });

    tryX(d.left - o.left, { type: 'vertical', px: o.left });
    tryX(d.right - o.right, { type: 'vertical', px: o.right });
    tryX(d.left - o.right, { type: 'vertical', px: o.right });
    tryX(d.right - o.left, { type: 'vertical', px: o.left });
  }

  const vpCx = window.innerWidth / 2;
  const vpCy = window.innerHeight / 2;
  tryX(dCx - vpCx, { type: 'vertical', px: vpCx });
  tryY(dCy - vpCy, { type: 'horizontal', px: vpCy });

  const guides: CtrlGuide[] = [];
  let x = nextLayout[dragKey].x;
  let y = nextLayout[dragKey].y;
  const finalX = bestX as { dist: number; guide: CtrlGuide } | null;
  const finalY = bestY as { dist: number; guide: CtrlGuide } | null;
  if (finalX) { x -= finalX.dist; guides.push(finalX.guide); }
  if (finalY) { y -= finalY.dist; guides.push(finalY.guide); }

  return { x, y, guides };
}

export default function App() {
  const [activeButtons, setActiveButtons] = useState<Set<string>>(new Set());
  const [log, setLog] = useState<LogEntry[]>([]);
  const [configMode, setConfigMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [layout, setLayout] = useState<LayoutMap>(loadLayout);
  const [ctrlGuides, setCtrlGuides] = useState<CtrlGuide[]>([]);
  const [visibility, setVisibility] = useState<VisibilityConfig>(loadVisibility);
  const dragging = useRef<DragState | null>(null);
  const layoutSnapshot = useRef<LayoutMap | null>(null);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const headerRef = useRef<HTMLDivElement>(null);
  const popFrameRef = useRef<HTMLDivElement>(null);
  const leftFrameRef = useRef<HTMLDivElement>(null);
  const rightFrameRef = useRef<HTMLDivElement>(null);
  const frameRefs = useRef<FrameRefs>({ pop: popFrameRef, left: leftFrameRef, right: rightFrameRef });
  const logIdRef = useRef(0);

  useEffect(() => {
    safeLocalSet(STORAGE_KEY_LAYOUT, layout);
  }, [layout]);

  useEffect(() => {
    safeLocalSet(STORAGE_KEY_VISIBILITY, visibility);
  }, [visibility]);

  const toggleControllerVisibility = useCallback((key: string) => {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key as keyof VisibilityConfig] }));
  }, []);

  const isElectron = !!window.electronAPI?.isElectron;

  // --- Keybinds: single source of truth ---
  const [keybinds, setKeybinds] = useState(readKeybinds);
  const keybindsRef = useRef(keybinds);
  keybindsRef.current = keybinds;

  const handleKeybindsChange = useCallback((newBinds: KeybindMap) => {
    setKeybinds(newBinds);
    safeLocalSet(STORAGE_KEY_KEYBINDS, newBinds);
  }, []);

  // --- Key server ---
  const { connected: keyServerConnected, sendKey } = useKeyServer();

  const handleButtonDown = useCallback((buttonName: string) => {
    setActiveButtons((prev) => new Set(prev).add(buttonName));
    setLog((prev) => [
      { id: ++logIdRef.current, time: Date.now(), action: 'press', button: buttonName },
      ...prev.slice(0, 49),
    ]);
    const bind = keybindsRef.current[buttonName];
    if (bind?.key) {
      const useRepeat = buttonName.startsWith('p-joy-') || buttonName.startsWith('p-drag-');
      sendKey(useRepeat ? 'repeat_start' : 'keydown', bind.key);
    }
  }, [sendKey]);

  const handleButtonUp = useCallback((buttonName: string) => {
    setActiveButtons((prev) => {
      const next = new Set(prev);
      next.delete(buttonName);
      return next;
    });
    setLog((prev) => [
      { id: ++logIdRef.current, time: Date.now(), action: 'release', button: buttonName },
      ...prev.slice(0, 49),
    ]);
    const bind = keybindsRef.current[buttonName];
    if (bind?.key) {
      const useRepeat = buttonName.startsWith('p-joy-') || buttonName.startsWith('p-drag-');
      sendKey(useRepeat ? 'repeat_stop' : 'keyup', bind.key);
    }
  }, [sendKey]);

  useKeybindListener(keybindsRef, handleButtonDown, handleButtonUp);

  // --- Layout drag & snap ---
  const handleCtrlDragStart = useCallback((key: string, e: React.MouseEvent | React.TouchEvent) => {
    if (!configMode) return;
    e.preventDefault();
    const { x, y } = getClientPos(e.nativeEvent);
    const cur = layoutRef.current[key];
    dragging.current = { key, startX: x - cur.x, startY: y - cur.y };
    document.body.style.cursor = 'grabbing';
  }, [configMode]);

  useEffect(() => {
    const clampY = (candidateY: number, key: string) => {
      const dragEl = frameRefs.current[key]?.current;
      const headerEl = headerRef.current;
      if (!dragEl || !headerEl) return candidateY;

      const elRect = dragEl.getBoundingClientRect();
      const curY = layoutRef.current[key].y;
      const minTop = headerEl.getBoundingClientRect().bottom;
      const maxBottom = window.innerHeight;

      const predictedTop = elRect.top + (candidateY - curY);
      const predictedBottom = elRect.bottom + (candidateY - curY);

      if (predictedTop < minTop) return curY + (minTop - elRect.top);
      if (predictedBottom > maxBottom) return curY + (maxBottom - elRect.bottom);
      return candidateY;
    };

    const onMove = (e: MouseEvent | TouchEvent) => {
      const d = dragging.current;
      if (!d) return;
      e.preventDefault();
      const { x, y } = getClientPos(e);
      const rawX = x - d.startX;
      const rawY = clampY(y - d.startY, d.key);

      const prev = layoutRef.current;
      const nextLayout = { ...prev, [d.key]: { ...prev[d.key], x: rawX, y: rawY } };

      const { x: sx, y: sy, guides: g } = calcCtrlSnaps(d.key, nextLayout, frameRefs.current, prev);
      const clampedY = clampY(sy, d.key);
      setCtrlGuides(g);
      setLayout({ ...nextLayout, [d.key]: { ...nextLayout[d.key], x: sx, y: clampedY } });
    };
    const onEnd = () => {
      if (dragging.current) {
        dragging.current = null;
        document.body.style.cursor = '';
        setCtrlGuides([]);
      }
    };
    window.addEventListener('mousemove', onMove, { passive: false });
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  const handleCtrlWheel = useCallback((key: string, e: React.WheelEvent) => {
    if (!configMode) return;
    e.preventDefault();
    e.stopPropagation();
    const delta = e.deltaY > 0 ? -0.03 : 0.03;
    setLayout((prev) => ({
      ...prev,
      [key]: { ...prev[key], scale: Math.max(0.3, Math.min(3, prev[key].scale + delta)) },
    }));
  }, [configMode]);

  const enterConfigMode = useCallback(() => {
    layoutSnapshot.current = structuredClone(layout);
    setConfigMode(true);
    setSettingsOpen(false);
    if (isElectron) window.electronAPI!.setFocusable(false);
  }, [layout, isElectron]);

  const applyConfig = useCallback(() => {
    layoutSnapshot.current = null;
    setConfigMode(false);
    setCtrlGuides([]);
  }, []);

  const cancelConfig = useCallback(() => {
    if (layoutSnapshot.current) {
      setLayout(layoutSnapshot.current);
      layoutSnapshot.current = null;
    }
    setConfigMode(false);
    setCtrlGuides([]);
  }, []);

  const resetLayout = useCallback(() => {
    setLayout(getLayoutDefaults());
    setCtrlGuides([]);
  }, []);

  return (
    <div className="app">
      {isElectron && (
        <div className="titlebar">
          <span className="titlebar-title">Typhoon Controller</span>
          <div className="titlebar-controls">
            <button
              className="titlebar-btn titlebar-minimize"
              onClick={() => window.electronAPI!.minimize()}
              aria-label="Minimize"
            >
              <svg viewBox="0 0 12 12" width="12" height="12"><path d="M2 6h8" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
            </button>
            <button
              className="titlebar-btn titlebar-close"
              onClick={() => window.electronAPI!.close()}
              aria-label="Close"
            >
              <svg viewBox="0 0 12 12" width="12" height="12"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
            </button>
          </div>
        </div>
      )}
      <header ref={headerRef} className="app-header">
        <div className="header-row">
          <div className="header-text">
            <h1 className="app-title">
              <span className="title-accent">Typhoon</span> Controller Emulator
            </h1>
            <p className="app-subtitle">Interactive Hardware Simulation</p>
          </div>
          <button
            className={`config-toggle ${settingsOpen ? 'active' : ''}`}
            onClick={() => {
              const next = !settingsOpen;
              setSettingsOpen(next);
              if (isElectron) window.electronAPI!.setFocusable(next);
            }}
          >
            <svg viewBox="0 0 24 24" className="config-icon" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
            </svg>
            Settings
          </button>
          <span
            className={`key-server-status ${keyServerConnected ? 'connected' : ''}`}
            title={keyServerConnected ? 'Key server connected' : 'Key server disconnected — OS-level keys unavailable'}
          >
            <span className="key-server-dot" />
            {keyServerConnected ? 'Keys Active' : 'Keys Offline'}
            {' \u00b7 '}
            {Object.keys(keybinds).length} binds
          </span>
        </div>
      </header>

      <SettingsPanel
        isOpen={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
          if (isElectron) window.electronAPI!.setFocusable(false);
        }}
        configMode={configMode}
        onEnterConfig={enterConfigMode}
        onResetLayout={resetLayout}
        visibility={visibility}
        onToggleVisibility={toggleControllerVisibility}
        keybinds={keybinds}
        onKeybindsChange={handleKeybindsChange}
        layout={layout}
        onLayoutChange={setLayout}
      />

      {ctrlGuides.map((g, i) => (
        <div
          key={i}
          className={`ctrl-snap-guide ctrl-snap-${g.type}`}
          style={g.type === 'vertical' ? { left: `${g.px}px` } : { top: `${g.px}px` }}
        />
      ))}

      <main className="app-main">
        <div className="controllers-row">
          {visibility.pop && (
            <div
              ref={popFrameRef}
              className={`ctrl-frame ${configMode ? 'configuring' : ''}`}
              style={{
                transform: `translate(${layout.pop.x}px, ${layout.pop.y}px) scale(${layout.pop.scale})`,
              }}
              onMouseDown={(e) => {
                if ((e.target as HTMLElement).closest('.pctrl-zone, .pctrl-btn')) return;
                handleCtrlDragStart('pop', e);
              }}
              onTouchStart={(e) => {
                if ((e.target as HTMLElement).closest('.pctrl-zone, .pctrl-btn')) return;
                handleCtrlDragStart('pop', e);
              }}
              onWheel={(e) => {
                if ((e.target as HTMLElement).closest('.pctrl-zone')) return;
                handleCtrlWheel('pop', e);
              }}
            >
              <PopController
                activeButtons={activeButtons}
                onButtonDown={handleButtonDown}
                onButtonUp={handleButtonUp}
                configMode={configMode}
              />
            </div>
          )}

          {visibility.left && (
            <div
              ref={leftFrameRef}
              className={`ctrl-frame ${configMode ? 'configuring' : ''}`}
              style={{
                transform: `translate(${layout.left.x}px, ${layout.left.y}px) scale(${layout.left.scale})`,
              }}
              onMouseDown={(e) => {
                if ((e.target as HTMLElement).closest('.btn-zone, .ctrl-btn')) return;
                handleCtrlDragStart('left', e);
              }}
              onTouchStart={(e) => {
                if ((e.target as HTMLElement).closest('.btn-zone, .ctrl-btn')) return;
                handleCtrlDragStart('left', e);
              }}
              onWheel={(e) => {
                if ((e.target as HTMLElement).closest('.btn-zone')) return;
                handleCtrlWheel('left', e);
              }}
            >
              <Controller
                activeButtons={activeButtons}
                onButtonDown={handleButtonDown}
                onButtonUp={handleButtonUp}
                configMode={configMode}
              />
            </div>
          )}

          {visibility.right && (
            <div
              ref={rightFrameRef}
              className={`ctrl-frame ${configMode ? 'configuring' : ''}`}
              style={{
                transform: `translate(${layout.right.x}px, ${layout.right.y}px) scale(${layout.right.scale})`,
              }}
              onMouseDown={(e) => {
                if ((e.target as HTMLElement).closest('.lctrl-zone, .lctrl-btn')) return;
                handleCtrlDragStart('right', e);
              }}
              onTouchStart={(e) => {
                if ((e.target as HTMLElement).closest('.lctrl-zone, .lctrl-btn')) return;
                handleCtrlDragStart('right', e);
              }}
              onWheel={(e) => {
                if ((e.target as HTMLElement).closest('.lctrl-zone')) return;
                handleCtrlWheel('right', e);
              }}
            >
              <LeftController
                activeButtons={activeButtons}
                onButtonDown={handleButtonDown}
                onButtonUp={handleButtonUp}
                configMode={configMode}
              />
            </div>
          )}
        </div>
        <StatusPanel activeButtons={activeButtons} log={log} />
      </main>

      {configMode && (
        <div className="config-bar">
          <button className="config-bar-cancel" onClick={cancelConfig}>
            Cancel
          </button>
          <button className="config-bar-apply" onClick={applyConfig}>
            Apply Changes
          </button>
        </div>
      )}
    </div>
  );
}
