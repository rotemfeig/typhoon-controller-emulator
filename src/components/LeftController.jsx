import { useState, useCallback, useRef, useEffect } from 'react';
import { calcSnaps } from '../utils/snap';
import './LeftController.css';

const IMG_SRC = './right-controller.png?v=4';

const STORAGE_KEY = 'typhoon-right-config-v3';

const DEFAULTS = {
  middle:  { top: 2.1194485224279935, left: 32.769230769230774, size: 35, rotate: 0 },
  trigger: { top: -7.735879769525504, left: 25, width: 50, height: 4, rotate: 0 },
};

function loadConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const merged = structuredClone(DEFAULTS);
      for (const key of Object.keys(merged)) {
        if (parsed[key]) merged[key] = { ...merged[key], ...parsed[key] };
      }
      return merged;
    }
  } catch { /* ignore */ }
  return structuredClone(DEFAULTS);
}

function saveConfig(config) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

function useConfigReload(setConfig) {
  useEffect(() => {
    const handler = (e) => {
      if (e.detail?.key === STORAGE_KEY) setConfig(loadConfig());
    };
    window.addEventListener('btn-config-update', handler);
    return () => window.removeEventListener('btn-config-update', handler);
  }, [setConfig]);
}

function useButtonHandlers(buttonName, onButtonDown, onButtonUp, disabled) {
  const pressed = useRef(false);

  const down = useCallback(
    (e) => {
      if (disabled) return;
      e.preventDefault();
      if (!pressed.current) {
        pressed.current = true;
        onButtonDown(buttonName);
      }
    },
    [buttonName, onButtonDown, disabled]
  );

  const up = useCallback(
    (e) => {
      if (disabled) return;
      e.preventDefault();
      if (pressed.current) {
        pressed.current = false;
        onButtonUp(buttonName);
      }
    },
    [buttonName, onButtonUp, disabled]
  );

  return {
    onMouseDown: down,
    onMouseUp: up,
    onMouseLeave: up,
    onTouchStart: down,
    onTouchEnd: up,
    onTouchCancel: up,
  };
}

function ControllerButton({ name, label, className, isActive, onButtonDown, onButtonUp, disabled, children }) {
  const handlers = useButtonHandlers(name, onButtonDown, onButtonUp, disabled);

  return (
    <button
      className={`lctrl-btn ${className} ${isActive ? 'active' : ''}`}
      aria-label={label}
      {...handlers}
    >
      {children}
    </button>
  );
}

export default function LeftController({ activeButtons, onButtonDown, onButtonUp, configMode }) {
  const [positions, setPositions] = useState(loadConfig);
  useConfigReload(setPositions);
  const [guides, setGuides] = useState([]);
  const containerRef = useRef(null);
  const dragging = useRef(null);
  const posRef = useRef(positions);
  posRef.current = positions;

  useEffect(() => {
    saveConfig(positions);
  }, [positions]);

  const getClientPos = (e) => {
    if (e.touches && e.touches.length > 0) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    return { x: e.clientX, y: e.clientY };
  };

  const handleDragStart = useCallback((key, e) => {
    if (!configMode) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = containerRef.current.getBoundingClientRect();
    const { x, y } = getClientPos(e);
    const elLeft = (positions[key].left / 100) * rect.width;
    const elTop = (positions[key].top / 100) * rect.height;

    dragging.current = {
      key,
      offsetX: x - rect.left - elLeft,
      offsetY: y - rect.top - elTop,
    };
    document.body.style.cursor = 'grabbing';
  }, [configMode, positions]);

  useEffect(() => {
    const handleMove = (e) => {
      const d = dragging.current;
      if (!d) return;
      e.preventDefault();
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const { x, y } = getClientPos(e);
      const newLeft = ((x - rect.left - d.offsetX) / rect.width) * 100;
      const newTop = ((y - rect.top - d.offsetY) / rect.height) * 100;

      const prev = posRef.current;
      const next = {
        ...prev,
        [d.key]: {
          ...prev[d.key],
          top: Math.max(-15, Math.min(100, newTop)),
          left: Math.max(-10, Math.min(95, newLeft)),
        },
      };
      if (d.key === 'trigger') {
        const { snappedTop, snappedLeft, guides: g } = calcSnaps(d.key, next, rect);
        setGuides(g);
        setPositions({
          ...next,
          [d.key]: { ...next[d.key], top: snappedTop, left: snappedLeft },
        });
      } else {
        setGuides([]);
        setPositions(next);
      }
    };

    const handleEnd = () => {
      if (dragging.current) {
        dragging.current = null;
        document.body.style.cursor = '';
        setGuides([]);
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: false });
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleEnd);
    window.addEventListener('touchcancel', handleEnd);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
      window.removeEventListener('touchcancel', handleEnd);
    };
  }, []);

  const handleWheel = useCallback((key, e) => {
    if (!configMode) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.5 : 0.5;
    setPositions((prev) => {
      const item = prev[key];
      if (item.width !== undefined) {
        return { ...prev, [key]: { ...item, width: Math.max(2, Math.min(200, item.width + delta * 2)) } };
      }
      return { ...prev, [key]: { ...item, size: Math.max(2, Math.min(200, item.size + delta)) } };
    });
  }, [configMode]);

  const p = positions;

  return (
    <div className="lctrl-wrapper">
      <div className="lctrl-container" ref={containerRef}>
        <img
          src={IMG_SRC}
          alt="Typhoon Right Controller"
          className="lctrl-image"
          draggable={false}
        />

        {guides.map((g, i) => (
          <div
            key={i}
            className={`snap-guide snap-${g.type}`}
            style={g.type === 'vertical' ? { left: `${g.pos}%` } : { top: `${g.pos}%` }}
          />
        ))}

        {/* Trigger */}
        <div
          className={`lctrl-zone lctrl-zone-trigger ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.trigger.top}%`,
            left: `${p.trigger.left}%`,
            width: `${p.trigger.width}%`,
            height: `${p.trigger.height}%`,
            transform: p.trigger.rotate ? `rotate(${p.trigger.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('trigger', e)}
          onTouchStart={(e) => handleDragStart('trigger', e)}
          onWheel={(e) => handleWheel('trigger', e)}
        >
          {configMode && <span className="lctrl-zone-label">TRIGGER</span>}
          {!configMode && (
            <ControllerButton
              name="r-trigger"
              label="Right Trigger"
              className="lctrl-btn-trigger"
              isActive={activeButtons.has('r-trigger')}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            >
              <span className="lctrl-trigger-label">TRIGGER</span>
            </ControllerButton>
          )}
        </div>

        {/* Middle Button */}
        <div
          className={`lctrl-zone lctrl-zone-middle ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.middle.top}%`,
            left: `${p.middle.left}%`,
            width: `${p.middle.size}%`,
            transform: p.middle.rotate ? `rotate(${p.middle.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('middle', e)}
          onTouchStart={(e) => handleDragStart('middle', e)}
          onWheel={(e) => handleWheel('middle', e)}
        >
          {configMode && <span className="lctrl-zone-label">MIDDLE</span>}
          {!configMode && (
            <ControllerButton
              name="r-middle"
              label="Right Middle"
              className="lctrl-btn-middle"
              isActive={activeButtons.has('r-middle')}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            />
          )}
        </div>
      </div>
    </div>
  );
}
