import { useState, useCallback, useRef, useEffect } from 'react';
import './PopController.css';

const IMG_SRC = './pop-controller.png?v=1';

const STORAGE_KEY = 'typhoon-pop-config-v1';

const DEFAULTS = {
  led:    { top: 6.38, left: 72.36, size: 4 },
  action: { top: 22.33, left: 64.15, size: 5 },
};

function loadConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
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

function PopButton({ name, label, className, isActive, onButtonDown, onButtonUp, disabled }) {
  const handlers = useButtonHandlers(name, onButtonDown, onButtonUp, disabled);

  return (
    <button
      className={`pctrl-btn ${className} ${isActive ? 'active' : ''}`}
      aria-label={label}
      {...handlers}
    />
  );
}

export default function PopController({ activeButtons, onButtonDown, onButtonUp, configMode }) {
  const [positions, setPositions] = useState(loadConfig);
  useConfigReload(setPositions);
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
      setPositions(next);
    };

    const handleEnd = () => {
      if (dragging.current) {
        dragging.current = null;
        document.body.style.cursor = '';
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
      return { ...prev, [key]: { ...item, size: Math.max(2, Math.min(200, item.size + delta)) } };
    });
  }, [configMode]);

  const p = positions;

  return (
    <div className="pctrl-wrapper">
      <div className="pctrl-container" ref={containerRef}>
        <img
          src={IMG_SRC}
          alt="Typhoon Pop Controller"
          className="pctrl-image"
          draggable={false}
        />

        {/* LED Indicator */}
        <div
          className={`pctrl-zone pctrl-zone-led ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.led.top}%`,
            left: `${p.led.left}%`,
            width: `${p.led.size}%`,
          }}
          onMouseDown={(e) => handleDragStart('led', e)}
          onTouchStart={(e) => handleDragStart('led', e)}
          onWheel={(e) => handleWheel('led', e)}
        >
          {configMode && <span className="pctrl-zone-label">LED</span>}
          {!configMode && <div className="pctrl-led" />}
        </div>

        {/* Red Action Button */}
        <div
          className={`pctrl-zone pctrl-zone-action ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.action.top}%`,
            left: `${p.action.left}%`,
            width: `${p.action.size}%`,
          }}
          onMouseDown={(e) => handleDragStart('action', e)}
          onTouchStart={(e) => handleDragStart('action', e)}
          onWheel={(e) => handleWheel('action', e)}
        >
          {configMode && <span className="pctrl-zone-label">ACTION</span>}
          {!configMode && (
            <PopButton
              name="p-action"
              label="Pop Action"
              className="pctrl-btn-action"
              isActive={activeButtons.has('p-action')}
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
