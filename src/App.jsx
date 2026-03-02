import { useState, useCallback, useRef, useEffect } from 'react';
import Controller from './components/Controller';
import LeftController from './components/LeftController';
import StatusPanel from './components/StatusPanel';
import SettingsPanel, { useKeybindListener } from './components/SettingsPanel';
import './App.css';

const LAYOUT_KEY = 'typhoon-layout-v2';
const LAYOUT_DEFAULTS = {
  left:  { x: 11.1, y: 142.46527009609375, scale: 1 },
  right: { x: 7.1, y: 142.46180725097656, scale: 0.8499999999999999 },
};

const CTRL_SNAP_PX = 12;

function sanitize(v, fallback) {
  return Number.isFinite(v) ? v : fallback;
}

function sanitizeLayout(l) {
  const d = LAYOUT_DEFAULTS;
  const out = {};
  for (const k of Object.keys(d)) {
    out[k] = {
      x: sanitize(l?.[k]?.x, d[k].x),
      y: sanitize(l?.[k]?.y, d[k].y),
      scale: sanitize(l?.[k]?.scale, d[k].scale),
    };
  }
  return out;
}

function loadLayout() {
  try {
    const saved = localStorage.getItem(LAYOUT_KEY);
    if (saved) return sanitizeLayout(JSON.parse(saved));
  } catch { /* ignore */ }
  return structuredClone(LAYOUT_DEFAULTS);
}

function calcCtrlSnaps(dragKey, nextLayout, frameRefs, prevLayout) {
  const otherKey = dragKey === 'left' ? 'right' : 'left';
  const dragEl = frameRefs[dragKey]?.current;
  const otherEl = frameRefs[otherKey]?.current;
  if (!dragEl || !otherEl) return { x: nextLayout[dragKey].x, y: nextLayout[dragKey].y, guides: [] };

  const dRect = dragEl.getBoundingClientRect();
  const oRect = otherEl.getBoundingClientRect();

  const dx = nextLayout[dragKey].x - prevLayout[dragKey].x;
  const dy = nextLayout[dragKey].y - prevLayout[dragKey].y;
  const d = {
    left: dRect.left + dx, top: dRect.top + dy,
    right: dRect.right + dx, bottom: dRect.bottom + dy,
    width: dRect.width, height: dRect.height,
  };
  const o = oRect;

  const dCx = d.left + d.width / 2;
  const dCy = d.top + d.height / 2;
  const oCx = o.left + o.width / 2;
  const oCy = o.top + o.height / 2;

  let bestX = null;
  let bestY = null;

  const tryX = (dist, guide) => {
    if (Math.abs(dist) < CTRL_SNAP_PX && (!bestX || Math.abs(dist) < Math.abs(bestX.dist)))
      bestX = { dist, guide };
  };
  const tryY = (dist, guide) => {
    if (Math.abs(dist) < CTRL_SNAP_PX && (!bestY || Math.abs(dist) < Math.abs(bestY.dist)))
      bestY = { dist, guide };
  };

  // Center-to-center
  tryX(dCx - oCx, { type: 'vertical', px: oCx });
  tryY(dCy - oCy, { type: 'horizontal', px: oCy });

  // Edge alignment
  tryY(d.top - o.top, { type: 'horizontal', px: o.top });
  tryY(d.bottom - o.bottom, { type: 'horizontal', px: o.bottom });
  tryY(d.top - o.bottom, { type: 'horizontal', px: o.bottom });
  tryY(d.bottom - o.top, { type: 'horizontal', px: o.top });

  tryX(d.left - o.left, { type: 'vertical', px: o.left });
  tryX(d.right - o.right, { type: 'vertical', px: o.right });
  tryX(d.left - o.right, { type: 'vertical', px: o.right });
  tryX(d.right - o.left, { type: 'vertical', px: o.left });

  // Snap to viewport center
  const vpCx = window.innerWidth / 2;
  const vpCy = window.innerHeight / 2;
  tryX(dCx - vpCx, { type: 'vertical', px: vpCx });
  tryY(dCy - vpCy, { type: 'horizontal', px: vpCy });

  const guides = [];
  let x = nextLayout[dragKey].x;
  let y = nextLayout[dragKey].y;
  if (bestX) { x -= bestX.dist; guides.push(bestX.guide); }
  if (bestY) { y -= bestY.dist; guides.push(bestY.guide); }

  return { x, y, guides };
}

export default function App() {
  const [activeButtons, setActiveButtons] = useState(new Set());
  const [log, setLog] = useState([]);
  const [configMode, setConfigMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [layout, setLayout] = useState(loadLayout);
  const [ctrlGuides, setCtrlGuides] = useState([]);
  const dragging = useRef(null);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const leftFrameRef = useRef(null);
  const rightFrameRef = useRef(null);
  const frameRefs = useRef({ left: leftFrameRef, right: rightFrameRef });

  useEffect(() => {
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
  }, [layout]);

  const handleButtonDown = useCallback((buttonName) => {
    setActiveButtons((prev) => new Set(prev).add(buttonName));
    setLog((prev) => [
      { id: Date.now(), action: 'press', button: buttonName },
      ...prev.slice(0, 49),
    ]);
  }, []);

  const handleButtonUp = useCallback((buttonName) => {
    setActiveButtons((prev) => {
      const next = new Set(prev);
      next.delete(buttonName);
      return next;
    });
    setLog((prev) => [
      { id: Date.now(), action: 'release', button: buttonName },
      ...prev.slice(0, 49),
    ]);
  }, []);

  useKeybindListener(handleButtonDown, handleButtonUp);

  const getClientPos = (e) => {
    if (e.touches && e.touches.length > 0) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    return { x: e.clientX, y: e.clientY };
  };

  const handleCtrlDragStart = useCallback((key, e) => {
    if (!configMode) return;
    e.preventDefault();
    const { x, y } = getClientPos(e);
    const cur = layoutRef.current[key];
    dragging.current = { key, startX: x - cur.x, startY: y - cur.y };
    document.body.style.cursor = 'grabbing';
  }, [configMode]);

  useEffect(() => {
    const onMove = (e) => {
      const d = dragging.current;
      if (!d) return;
      e.preventDefault();
      const { x, y } = getClientPos(e);
      const rawX = x - d.startX;
      const rawY = y - d.startY;

      const prev = layoutRef.current;
      const nextLayout = { ...prev, [d.key]: { ...prev[d.key], x: rawX, y: rawY } };

      const { x: sx, y: sy, guides: g } = calcCtrlSnaps(d.key, nextLayout, frameRefs.current, prev);
      setCtrlGuides(g);
      setLayout({ ...nextLayout, [d.key]: { ...nextLayout[d.key], x: sx, y: sy } });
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

  const handleCtrlWheel = useCallback((key, e) => {
    if (!configMode) return;
    e.preventDefault();
    e.stopPropagation();
    const delta = e.deltaY > 0 ? -0.03 : 0.03;
    setLayout((prev) => ({
      ...prev,
      [key]: { ...prev[key], scale: Math.max(0.3, Math.min(3, prev[key].scale + delta)) },
    }));
  }, [configMode]);

  const resetLayout = useCallback(() => {
    setLayout(structuredClone(LAYOUT_DEFAULTS));
    setCtrlGuides([]);
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-row">
          <div className="header-text">
            <h1 className="app-title">
              <span className="title-accent">Typhoon</span> Controller Emulator
            </h1>
            <p className="app-subtitle">Interactive Hardware Simulation</p>
          </div>
          <button
            className={`config-toggle ${settingsOpen ? 'active' : ''}`}
            onClick={() => setSettingsOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" className="config-icon" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
            </svg>
            Settings
          </button>
        </div>
      </header>

      <SettingsPanel
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        configMode={configMode}
        onToggleConfig={() => setConfigMode((v) => !v)}
        onResetLayout={resetLayout}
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
          <div
            ref={leftFrameRef}
            className={`ctrl-frame ${configMode ? 'configuring' : ''}`}
            style={{
              transform: `translate(${layout.left.x}px, ${layout.left.y}px) scale(${layout.left.scale})`,
            }}
            onMouseDown={(e) => {
              if (e.target.closest('.btn-zone, .ctrl-btn')) return;
              handleCtrlDragStart('left', e);
            }}
            onTouchStart={(e) => {
              if (e.target.closest('.btn-zone, .ctrl-btn')) return;
              handleCtrlDragStart('left', e);
            }}
            onWheel={(e) => {
              if (e.target.closest('.btn-zone')) return;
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

          <div
            ref={rightFrameRef}
            className={`ctrl-frame ${configMode ? 'configuring' : ''}`}
            style={{
              transform: `translate(${layout.right.x}px, ${layout.right.y}px) scale(${layout.right.scale})`,
            }}
            onMouseDown={(e) => {
              if (e.target.closest('.lctrl-zone, .lctrl-btn')) return;
              handleCtrlDragStart('right', e);
            }}
            onTouchStart={(e) => {
              if (e.target.closest('.lctrl-zone, .lctrl-btn')) return;
              handleCtrlDragStart('right', e);
            }}
            onWheel={(e) => {
              if (e.target.closest('.lctrl-zone')) return;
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
        </div>
        <StatusPanel activeButtons={activeButtons} log={log} />
      </main>
    </div>
  );
}
