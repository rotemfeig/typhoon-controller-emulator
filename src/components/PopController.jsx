import { useState, useCallback, useRef, useEffect } from 'react';
import './PopController.css';

const IMG_SRC = './pop-controller.png?v=1';

const STORAGE_KEY = 'typhoon-pop-config-v1';

const DEFAULTS = {
  led:    { top: 6.38, left: 72.36, size: 4, rotate: 0 },
  action: { top: 22.43, left: 64.15, size: 5, rotate: 0 },
  lever:  { top: 6.96, left: 31.71, size: 17, height: 15, rotate: -24 },
  lever2: { top: 9.12, left: 5.93, size: 18, height: 9.5, rotate: 45 },
  dpad:   { top: 11.99, left: 74.43, size: 21.5, rotate: 0 },
  joystick: { top: 26.54, left: 32.59, size: 16.5, rotate: 0 },
};

const POP_DPAD_DIRS = ['up', 'down', 'left', 'right'];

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

function PopLever({ btnUp = 'p-lever-up', btnDown = 'p-lever-down', activeButtons, onButtonDown, onButtonUp, disabled }) {
  const [position, setPosition] = useState('center');

  const goTo = useCallback((newPos) => {
    if (disabled) return;
    setPosition((prev) => {
      if (prev === newPos) return prev;
      if (prev === 'up') onButtonUp(btnUp);
      else if (prev === 'down') onButtonUp(btnDown);
      if (newPos === 'up') onButtonDown(btnUp);
      else if (newPos === 'down') onButtonDown(btnDown);
      return newPos;
    });
  }, [disabled, onButtonDown, onButtonUp, btnUp, btnDown]);

  const handleClick = useCallback((zone) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    if (zone === 'up') {
      goTo(position === 'down' ? 'center' : 'up');
    } else {
      goTo(position === 'up' ? 'center' : 'down');
    }
  }, [disabled, position, goTo]);

  return (
    <div className={`pctrl-switch pctrl-switch--${position}`}>
      <div className="pctrl-switch-hitzone pctrl-switch-hitzone--up"
        onMouseDown={handleClick('up')}
        onTouchStart={handleClick('up')}
      />
      <div className="pctrl-switch-hitzone pctrl-switch-hitzone--down"
        onMouseDown={handleClick('down')}
        onTouchStart={handleClick('down')}
      />
      <div className="pctrl-switch-body">
        <div className="pctrl-switch-ridges" />
      </div>
    </div>
  );
}

const JOYSTICK_DEAD_ZONE = 0.2;

function getDirections(angle, dist) {
  if (dist < JOYSTICK_DEAD_ZONE) return [];
  const deg = ((angle * 180) / Math.PI + 360) % 360;
  if (deg >= 247.5 && deg < 292.5) return ['p-joy-up'];
  if (deg >= 292.5 && deg < 337.5) return ['p-joy-up', 'p-joy-right'];
  if (deg >= 337.5 || deg < 22.5)  return ['p-joy-right'];
  if (deg >= 22.5  && deg < 67.5)  return ['p-joy-right', 'p-joy-down'];
  if (deg >= 67.5  && deg < 112.5) return ['p-joy-down'];
  if (deg >= 112.5 && deg < 157.5) return ['p-joy-down', 'p-joy-left'];
  if (deg >= 157.5 && deg < 202.5) return ['p-joy-left'];
  return ['p-joy-left', 'p-joy-up'];
}

function PopJoystick({ onButtonDown, onButtonUp, disabled }) {
  const trackRef = useRef(null);
  const dragging = useRef(false);
  const heldDirs = useRef(new Set());
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });

  const getPointer = (e) => {
    if (e.touches?.length > 0) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    return { x: e.clientX, y: e.clientY };
  };

  const updateDirs = useCallback((newDirs) => {
    const newSet = new Set(newDirs);
    for (const dir of heldDirs.current) {
      if (!newSet.has(dir)) onButtonUp(dir);
    }
    for (const dir of newSet) {
      if (!heldDirs.current.has(dir)) onButtonDown(dir);
    }
    heldDirs.current = newSet;
  }, [onButtonDown, onButtonUp]);

  const processPosition = useCallback((px, py) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = rect.width / 2;
    let dx = (px - cx) / radius;
    let dy = (py - cy) / radius;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 1) { dx /= dist; dy /= dist; }
    setKnobPos({ x: dx, y: dy });
    const clampedDist = Math.min(dist, 1);
    const angle = Math.atan2(dy, dx);
    updateDirs(getDirections(angle, clampedDist));
  }, [updateDirs]);

  const handleStart = useCallback((e) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    dragging.current = true;
    const { x, y } = getPointer(e);
    processPosition(x, y);
  }, [disabled, processPosition]);

  useEffect(() => {
    const onMove = (e) => {
      if (!dragging.current) return;
      e.preventDefault();
      const { x, y } = getPointer(e);
      processPosition(x, y);
    };

    const onEnd = () => {
      if (!dragging.current) return;
      dragging.current = false;
      setKnobPos({ x: 0, y: 0 });
      for (const dir of heldDirs.current) onButtonUp(dir);
      heldDirs.current = new Set();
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
  }, [processPosition, onButtonUp]);

  const isActive = knobPos.x !== 0 || knobPos.y !== 0;
  const knobTravel = 38;

  return (
    <div
      className={`pctrl-joystick ${isActive ? 'active' : ''}`}
      ref={trackRef}
      onMouseDown={handleStart}
      onTouchStart={handleStart}
    >
      <div className="pctrl-joystick-well" />
      <div
        className="pctrl-joystick-knob"
        style={{
          transform: `translate(${knobPos.x * knobTravel}%, ${knobPos.y * knobTravel}%)`,
          transition: dragging.current ? 'none' : 'transform 0.15s ease-out',
        }}
      >
        <div className="pctrl-joystick-cap" />
      </div>
    </div>
  );
}

function PopButton({ name, label, className, isActive, onButtonDown, onButtonUp, disabled, children }) {
  const handlers = useButtonHandlers(name, onButtonDown, onButtonUp, disabled);

  return (
    <button
      className={`pctrl-btn ${className} ${isActive ? 'active' : ''}`}
      aria-label={label}
      {...handlers}
    >
      {children}
    </button>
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
      if (item.height != null) {
        const prop = e.ctrlKey ? 'size' : 'height';
        return { ...prev, [key]: { ...item, [prop]: Math.max(2, Math.min(200, item[prop] + delta)) } };
      }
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
            transform: p.led.rotate ? `rotate(${p.led.rotate}deg)` : undefined,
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
            transform: p.action.rotate ? `rotate(${p.action.rotate}deg)` : undefined,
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

        {/* Lever (Up/Down) */}
        <div
          className={`pctrl-zone pctrl-zone-lever ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.lever.top}%`,
            left: `${p.lever.left}%`,
            width: `${p.lever.size}%`,
            height: `${p.lever.height}%`,
            transform: p.lever.rotate ? `rotate(${p.lever.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('lever', e)}
          onTouchStart={(e) => handleDragStart('lever', e)}
          onWheel={(e) => handleWheel('lever', e)}
        >
          {configMode && <span className="pctrl-zone-label">LEVER</span>}
          {!configMode && (
            <PopLever
              activeButtons={activeButtons}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            />
          )}
        </div>

        {/* Lever 2 (Left/Right) */}
        <div
          className={`pctrl-zone pctrl-zone-lever pctrl-zone-lever2 ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.lever2.top}%`,
            left: `${p.lever2.left}%`,
            width: `${p.lever2.size}%`,
            height: `${p.lever2.height}%`,
            transform: p.lever2.rotate ? `rotate(${p.lever2.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('lever2', e)}
          onTouchStart={(e) => handleDragStart('lever2', e)}
          onWheel={(e) => handleWheel('lever2', e)}
        >
          {configMode && <span className="pctrl-zone-label">LEVER 2</span>}
          {!configMode && (
            <PopLever
              btnUp="p-lever-right"
              btnDown="p-lever-left"
              activeButtons={activeButtons}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            />
          )}
        </div>

        {/* D-Pad */}
        <div
          className={`pctrl-zone pctrl-zone-dpad ${configMode ? 'configuring' : ''}`}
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
          {configMode && <span className="pctrl-zone-label">D-PAD</span>}
          {!configMode && <>
            {POP_DPAD_DIRS.map((dir) => (
              <PopButton
                key={dir}
                name={`p-dpad-${dir}`}
                label={`Pop D-Pad ${dir}`}
                className={`pctrl-dpad-btn pctrl-dpad-${dir}`}
                isActive={activeButtons.has(`p-dpad-${dir}`)}
                onButtonDown={onButtonDown}
                onButtonUp={onButtonUp}
                disabled={configMode}
              >
                <svg viewBox="0 0 24 24" className="pctrl-dpad-arrow">
                  <path d="M12 2l-9 14h18z" />
                </svg>
              </PopButton>
            ))}
            <PopButton
              name="p-dpad-center"
              label="Pop D-Pad Center"
              className="pctrl-dpad-btn pctrl-dpad-center"
              isActive={activeButtons.has('p-dpad-center')}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            />
          </>}
        </div>

        {/* Joystick */}
        <div
          className={`pctrl-zone pctrl-zone-joystick ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.joystick.top}%`,
            left: `${p.joystick.left}%`,
            width: `${p.joystick.size}%`,
          }}
          onMouseDown={(e) => handleDragStart('joystick', e)}
          onTouchStart={(e) => handleDragStart('joystick', e)}
          onWheel={(e) => handleWheel('joystick', e)}
        >
          {configMode && <span className="pctrl-zone-label">JOYSTICK</span>}
          {!configMode && (
            <PopJoystick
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
