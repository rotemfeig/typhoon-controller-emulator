import { useState, useCallback, useRef, useEffect } from 'react';
import './PopController.css';

const IMG_SRC = './pop-controller.png?v=1';

const STORAGE_KEY = 'typhoon-pop-config-v1';

const DEFAULTS = {
  led:    { top: 6.653332461598456, left: 69.66202587921016, size: 4, rotate: 0 },
  action: { top: 22.605125312460164, left: 62.2583230787838, size: 5, rotate: 0 },
  lever:  { top: 7.14, left: 32.8, size: 17, height: 15, rotate: -24 },
  lever2: { top: 9.45, left: 9.63, size: 18, height: 9.5, rotate: 45 },
  dpad:   { top: 13.4, left: 72.83, size: 16, rotate: 0 },
  joystick: { top: 26.27, left: 33.36, size: 16.5, rotate: 0 },
  backBottom: { top: 63.481881410556326, left: 34.53236652921024, size: 8, rotate: 0 },
  dragLever: { top: 40.88, left: 47.63145020618465, size: 14, height: 12, rotate: -90 },
  lever3: { top: 9.29, left: 94.59, size: 17, height: 15, rotate: 0 },
  toggle: { top: 10.886932695006942, left: -6.887633470789763, size: 18, rotate: -90 },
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

const LEVER_RETURN_MS = 200;

function PopLever({ btnUp = 'p-lever-up', btnDown = 'p-lever-down', activeButtons, onButtonDown, onButtonUp, disabled }) {
  const [position, setPosition] = useState('center');
  const returnTimer = useRef(null);

  useEffect(() => {
    return () => { if (returnTimer.current) clearTimeout(returnTimer.current); };
  }, []);

  const handleClick = useCallback((zone) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;

    if (returnTimer.current) {
      clearTimeout(returnTimer.current);
      returnTimer.current = null;
    }

    const dir = zone === 'up' ? 'up' : 'down';
    const btn = dir === 'up' ? btnUp : btnDown;

    setPosition((prev) => {
      if (prev === 'up') onButtonUp(btnUp);
      else if (prev === 'down') onButtonUp(btnDown);
      return dir;
    });
    onButtonDown(btn);

    returnTimer.current = setTimeout(() => {
      returnTimer.current = null;
      setPosition('center');
      onButtonUp(btn);
    }, LEVER_RETURN_MS);
  }, [disabled, onButtonDown, onButtonUp, btnUp, btnDown]);

  return (
    <div className={`pctrl-switch pctrl-switch--${position}`}>
      <div className="pctrl-switch-track">
        <div className="pctrl-switch-notch pctrl-switch-notch--up" />
        <div className="pctrl-switch-notch pctrl-switch-notch--center" />
        <div className="pctrl-switch-notch pctrl-switch-notch--down" />
      </div>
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

const DRAG_DEAD_ZONE = 0.2;
const DRAG_FULL_PX = 30;

function PopDragLever({ onButtonDown, onButtonUp, disabled }) {
  const trackRef = useRef(null);
  const dragging = useRef(false);
  const grabOrigin = useRef({ x: 0, y: 0 });
  const heldDir = useRef(null);
  const [dragPos, setDragPos] = useState(0);

  const getPointer = (e) => {
    if (e.touches?.length > 0) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    return { x: e.clientX, y: e.clientY };
  };

  const updateDir = useCallback((newDir) => {
    if (heldDir.current === newDir) return;
    if (heldDir.current) onButtonUp(heldDir.current);
    if (newDir) onButtonDown(newDir);
    heldDir.current = newDir;
  }, [onButtonDown, onButtonUp]);

  const processDelta = useCallback((px, py) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const isHorizontal = rect.width > rect.height;
    const delta = isHorizontal
      ? (px - grabOrigin.current.x)
      : (py - grabOrigin.current.y);
    let norm = delta / DRAG_FULL_PX;
    norm = Math.max(-1, Math.min(1, norm));
    setDragPos(norm);
    if (norm < -DRAG_DEAD_ZONE) updateDir('p-drag-up');
    else if (norm > DRAG_DEAD_ZONE) updateDir('p-drag-down');
    else updateDir(null);
  }, [updateDir]);

  const handleStart = useCallback((e) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    dragging.current = true;
    const pt = getPointer(e);
    grabOrigin.current = pt;
    setDragPos(0);
  }, [disabled]);

  useEffect(() => {
    const onMove = (e) => {
      if (!dragging.current) return;
      e.preventDefault();
      const { x, y } = getPointer(e);
      processDelta(x, y);
    };
    const onEnd = () => {
      if (!dragging.current) return;
      dragging.current = false;
      setDragPos(0);
      if (heldDir.current) {
        onButtonUp(heldDir.current);
        heldDir.current = null;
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
  }, [processDelta, onButtonUp]);

  const travel = 18;

  return (
    <div
      className={`pctrl-drag-lever ${dragPos !== 0 ? 'active' : ''}`}
      ref={trackRef}
      onMouseDown={handleStart}
      onTouchStart={handleStart}
    >
      <div
        className="pctrl-drag-lever-body"
        style={{
          transform: `translateY(${dragPos * travel}%)`,
          transition: dragging.current ? 'none' : 'transform 0.12s ease-out',
        }}
      >
        <div className="pctrl-drag-lever-ridges" />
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

function PopToggleSwitch({ name, isActive, onButtonDown, onButtonUp, disabled }) {
  const handleToggle = useCallback((e) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (isActive) onButtonUp(name);
    else onButtonDown(name);
  }, [disabled, isActive, name, onButtonDown, onButtonUp]);

  return (
    <div
      className={`pctrl-toggle ${isActive ? 'on' : ''}`}
      onClick={handleToggle}
      onTouchStart={handleToggle}
    >
      <div className="pctrl-toggle-collar" />
      <div className="pctrl-toggle-stick">
        <div className="pctrl-toggle-tip" />
      </div>
      <div className="pctrl-toggle-glow" />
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

        {/* Back Bottom Button */}
        <div
          className={`pctrl-zone pctrl-zone-backbottom ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.backBottom.top}%`,
            left: `${p.backBottom.left}%`,
            width: `${p.backBottom.size}%`,
            transform: p.backBottom.rotate ? `rotate(${p.backBottom.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('backBottom', e)}
          onTouchStart={(e) => handleDragStart('backBottom', e)}
          onWheel={(e) => handleWheel('backBottom', e)}
        >
          {configMode && <span className="pctrl-zone-label">BACK BTN</span>}
          {!configMode && (
            <PopButton
              name="p-back-bottom"
              label="Pop Back Bottom"
              className="pctrl-btn-back-bottom"
              isActive={activeButtons.has('p-back-bottom')}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            />
          )}
        </div>

        {/* Drag Lever */}
        <div
          className={`pctrl-zone pctrl-zone-lever pctrl-zone-drag-lever ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.dragLever.top}%`,
            left: `${p.dragLever.left}%`,
            width: `${p.dragLever.size}%`,
            height: `${p.dragLever.height}%`,
            transform: p.dragLever.rotate ? `rotate(${p.dragLever.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('dragLever', e)}
          onTouchStart={(e) => handleDragStart('dragLever', e)}
          onWheel={(e) => handleWheel('dragLever', e)}
        >
          {configMode && <span className="pctrl-zone-label">DRAG LVR</span>}
          {!configMode && (
            <PopDragLever
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            />
          )}
        </div>

        {/* Lever 3 (Up/Down) */}
        <div
          className={`pctrl-zone pctrl-zone-lever ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.lever3.top}%`,
            left: `${p.lever3.left}%`,
            width: `${p.lever3.size}%`,
            height: `${p.lever3.height}%`,
            transform: p.lever3.rotate ? `rotate(${p.lever3.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('lever3', e)}
          onTouchStart={(e) => handleDragStart('lever3', e)}
          onWheel={(e) => handleWheel('lever3', e)}
        >
          {configMode && <span className="pctrl-zone-label">LEVER 3</span>}
          {!configMode && (
            <PopLever
              btnUp="p-lever3-up"
              btnDown="p-lever3-down"
              activeButtons={activeButtons}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            />
          )}
        </div>

        {/* Toggle Switch */}
        <div
          className={`pctrl-zone pctrl-zone-toggle ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.toggle.top}%`,
            left: `${p.toggle.left}%`,
            width: `${p.toggle.size}%`,
            transform: p.toggle.rotate ? `rotate(${p.toggle.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('toggle', e)}
          onTouchStart={(e) => handleDragStart('toggle', e)}
          onWheel={(e) => handleWheel('toggle', e)}
        >
          {configMode && <span className="pctrl-zone-label">TOGGLE</span>}
          {!configMode && (
            <PopToggleSwitch
              name="p-toggle"
              isActive={activeButtons.has('p-toggle')}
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
