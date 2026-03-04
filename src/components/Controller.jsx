import { useState, useCallback, useRef, useEffect } from 'react';
import { calcSnaps } from '../utils/snap';
import './Controller.css';

const STORAGE_KEY = 'typhoon-btn-config-v4';
const DPAD_DIRECTIONS = ['up', 'down', 'left', 'right'];

const DEFAULTS = {
  push:    { top: 13.62895473569718, left: 8, size: 19, rotate: 0 },
  dpad:    { top: 7.593480167413519, left: 38, size: 23, rotate: 0 },
  action:  { top: 16.735378440548164, left: 75.30769230769229, size: 12.5, rotate: 0 },
  trigger: { top: -10.79674008370676, left: 25, width: 50, height: 7, rotate: 0 },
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
      className={`ctrl-btn ${className} ${isActive ? 'active' : ''}`}
      aria-label={label}
      {...handlers}
    >
      {children}
    </button>
  );
}

export default function Controller({ activeButtons, onButtonDown, onButtonUp, configMode }) {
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
    <div className="controller-wrapper">
      <div className="controller-container" ref={containerRef}>
        <img
          src="./left-controller.png?v=4"
          alt="Typhoon Left Controller"
          className="controller-image"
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
          className={`btn-zone zone-trigger ${configMode ? 'configuring' : ''}`}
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
          {configMode && <span className="zone-label">TRIGGER</span>}
          {!configMode && (
            <ControllerButton
              name="l-trigger"
              label="Left Trigger"
              className="btn-trigger"
              isActive={activeButtons.has('l-trigger')}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            >
              <span className="trigger-label">TRIGGER</span>
            </ControllerButton>
          )}
        </div>

        {/* Push Button (left) */}
        <div
          className={`btn-zone zone-push ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.push.top}%`,
            left: `${p.push.left}%`,
            width: `${p.push.size}%`,
            transform: p.push.rotate ? `rotate(${p.push.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('push', e)}
          onTouchStart={(e) => handleDragStart('push', e)}
          onWheel={(e) => handleWheel('push', e)}
        >
          {configMode && <span className="zone-label">PUSH</span>}
          {!configMode && (
            <ControllerButton
              name="push"
              label="Push"
              className="btn-push"
              isActive={activeButtons.has('push')}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            />
          )}
        </div>

        {/* D-Pad (center) */}
        <div
          className={`btn-zone zone-dpad ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.dpad.top}%`,
            left: `${p.dpad.left}%`,
            width: `${p.dpad.size}%`,
            transform: p.dpad.rotate ? `rotate(${p.dpad.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('dpad', e)}
          onTouchStart={(e) => handleDragStart('dpad', e)}
          onWheel={(e) => handleWheel('dpad', e)}
        >
          {configMode && <span className="zone-label">D-PAD</span>}
          {!configMode &&
            DPAD_DIRECTIONS.map((dir) => (
              <ControllerButton
                key={dir}
                name={`dpad-${dir}`}
                label={`D-Pad ${dir}`}
                className={`dpad-btn dpad-${dir}`}
                isActive={activeButtons.has(`dpad-${dir}`)}
                onButtonDown={onButtonDown}
                onButtonUp={onButtonUp}
                disabled={configMode}
              >
                <svg viewBox="0 0 24 24" className="dpad-arrow">
                  <path d="M12 4l-6 8h12z" />
                </svg>
              </ControllerButton>
            ))
          }
        </div>

        {/* Action Button (right — red) */}
        <div
          className={`btn-zone zone-action ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.action.top}%`,
            left: `${p.action.left}%`,
            width: `${p.action.size}%`,
            transform: p.action.rotate ? `rotate(${p.action.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('action', e)}
          onTouchStart={(e) => handleDragStart('action', e)}
          onWheel={(e) => handleWheel('action', e)}
        >
          {configMode && <span className="zone-label">ACTION</span>}
          {!configMode && (
            <ControllerButton
              name="action"
              label="Action"
              className="btn-action"
              isActive={activeButtons.has('action')}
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
