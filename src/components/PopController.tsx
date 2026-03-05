import { useState, useCallback, useRef, useEffect, ReactNode } from 'react';
import type React from 'react';
import { STORAGE_KEY_POP, LEVER_RETURN_MS, DRAG_DEAD_ZONE, DRAG_FULL_PX, JOYSTICK_DEAD_ZONE } from '../constants';
import { ControllerProps } from '../types';
import useControllerConfig from '../hooks/useControllerConfig';
import useControllerDrag from '../hooks/useControllerDrag';
import useButtonHandlers from '../hooks/useButtonHandlers';
import './PopController.css';

interface ButtonHandlerProps {
  onButtonDown: (name: string) => void;
  onButtonUp: (name: string) => void;
  disabled: boolean;
}

interface PopLeverProps extends ButtonHandlerProps {
  btnUp?: string;
  btnDown?: string;
  activeButtons: Set<string>;
}

interface PopToggleSwitchProps extends ButtonHandlerProps {
  name: string;
  isActive: boolean;
}

interface PopButtonProps extends ButtonHandlerProps {
  name: string;
  label: string;
  className: string;
  isActive: boolean;
  children?: ReactNode;
}

const DEFAULTS = {
  led:        { top: 6.653332461598456, left: 69.66202587921016, size: 4, rotate: 0 },
  action:     { top: 22.605125312460164, left: 62.2583230787838, size: 5, rotate: 0 },
  lever:      { top: 7.14, left: 32.8, size: 17, height: 15, rotate: -24 },
  lever2:     { top: 9.45, left: 9.63, size: 18, height: 9.5, rotate: 45 },
  dpad:       { top: 13.4, left: 72.83, size: 16, rotate: 0 },
  dpad2:      { top: 34.5, left: 71.2, size: 15, rotate: 0 },
  joystick:   { top: 26.27, left: 33.36, size: 16.5, rotate: 0 },
  backBottom: { top: 63.481881410556326, left: 34.53236652921024, size: 8, rotate: 0 },
  dragLever:  { top: 40.88, left: 47.63145020618465, size: 14, height: 12, rotate: -90 },
  lever3:     { top: 9.29, left: 94.59, size: 17, height: 15, rotate: 0 },
  toggle:     { top: 10.886932695006942, left: -6.887633470789763, size: 18, rotate: -90 },
};

const POP_DPAD_DIRS = ['up', 'down', 'left', 'right'] as const;

function PopLever({ btnUp = 'p-lever-up', btnDown = 'p-lever-down', activeButtons, onButtonDown, onButtonUp, disabled }: PopLeverProps) {
  const [position, setPosition] = useState<'center' | 'up' | 'down'>('center');
  const returnTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => { if (returnTimer.current) clearTimeout(returnTimer.current); };
  }, []);

  const positionRef = useRef<'center' | 'up' | 'down'>('center');

  const handleClick = useCallback((zone: string) => (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;

    if (returnTimer.current) {
      clearTimeout(returnTimer.current);
      returnTimer.current = null;
    }

    const dir = zone === 'up' ? 'up' : 'down';
    const btn = dir === 'up' ? btnUp : btnDown;

    const prev = positionRef.current;
    if (prev === 'up') onButtonUp(btnUp);
    else if (prev === 'down') onButtonUp(btnDown);

    positionRef.current = dir;
    setPosition(dir);
    onButtonDown(btn);

    returnTimer.current = setTimeout(() => {
      returnTimer.current = null;
      positionRef.current = 'center';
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

function PopDragLever({ onButtonDown, onButtonUp, disabled }: ButtonHandlerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const grabOrigin = useRef({ x: 0, y: 0 });
  const heldDir = useRef<string | null>(null);
  const [dragPos, setDragPos] = useState(0);

  const getPointer = (e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent): { x: number; y: number } => {
    if ('touches' in e && e.touches.length > 0) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    return { x: (e as MouseEvent | React.MouseEvent).clientX, y: (e as MouseEvent | React.MouseEvent).clientY };
  };

  const updateDir = useCallback((newDir: string | null) => {
    if (heldDir.current === newDir) return;
    if (heldDir.current) onButtonUp(heldDir.current);
    if (newDir) onButtonDown(newDir);
    heldDir.current = newDir;
  }, [onButtonDown, onButtonUp]);

  const processDelta = useCallback((px: number, py: number) => {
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

  const handleStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    dragging.current = true;
    const pt = getPointer(e);
    grabOrigin.current = pt;
    setDragPos(0);
  }, [disabled]);

  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!dragging.current) return;
      e.preventDefault();
      const ptr = 'touches' in e && e.touches.length > 0
        ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
        : { x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY };
      processDelta(ptr.x, ptr.y);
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

function getDirections(angle: number, dist: number): string[] {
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

function PopJoystick({ onButtonDown, onButtonUp, disabled }: ButtonHandlerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const heldDirs = useRef(new Set<string>());
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });

  const getPointer = (e: React.MouseEvent | React.TouchEvent): { x: number; y: number } => {
    if ('touches' in e && e.touches.length > 0) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    return { x: (e as React.MouseEvent).clientX, y: (e as React.MouseEvent).clientY };
  };

  const updateDirs = useCallback((newDirs: string[]) => {
    const newSet = new Set<string>(newDirs);
    for (const dir of heldDirs.current) {
      if (!newSet.has(dir)) onButtonUp(dir);
    }
    for (const dir of newSet) {
      if (!heldDirs.current.has(dir)) onButtonDown(dir);
    }
    heldDirs.current = newSet;
  }, [onButtonDown, onButtonUp]);

  const processPosition = useCallback((px: number, py: number) => {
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

  const handleStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    dragging.current = true;
    const { x, y } = getPointer(e);
    processPosition(x, y);
  }, [disabled, processPosition]);

  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!dragging.current) return;
      e.preventDefault();
      const ptr = 'touches' in e && (e as TouchEvent).touches.length > 0
        ? { x: (e as TouchEvent).touches[0].clientX, y: (e as TouchEvent).touches[0].clientY }
        : { x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY };
      processPosition(ptr.x, ptr.y);
    };

    const onEnd = () => {
      if (!dragging.current) return;
      dragging.current = false;
      setKnobPos({ x: 0, y: 0 });
      for (const dir of heldDirs.current) onButtonUp(dir);
      heldDirs.current = new Set<string>();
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

function PopToggleSwitch({ name, isActive, onButtonDown, onButtonUp, disabled }: PopToggleSwitchProps) {
  const touchedRef = useRef(false);

  const handleToggle = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'touchstart') {
      touchedRef.current = true;
    } else if (touchedRef.current) {
      touchedRef.current = false;
      return;
    }
    if (isActive) onButtonUp(name);
    else onButtonDown(name);
  }, [disabled, isActive, name, onButtonDown, onButtonUp]);

  return (
    <div
      className={`pctrl-toggle ${isActive ? 'on' : ''}`}
      onMouseDown={handleToggle}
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

function PopButton({ name, label, className, isActive, onButtonDown, onButtonUp, disabled, children }: PopButtonProps) {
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

export default function PopController({ activeButtons, onButtonDown, onButtonUp, configMode }: ControllerProps) {
  const [positions, setPositions] = useControllerConfig(STORAGE_KEY_POP, DEFAULTS);
  const containerRef = useRef<HTMLDivElement>(null);

  const { handleDragStart, handleWheel } = useControllerDrag({
    configMode, positions, setPositions, containerRef,
    wheelBehavior: 'pop',
  });

  const p = positions;

  return (
    <div className="pctrl-wrapper">
      <div className="pctrl-container" ref={containerRef}>
        <img
          src="./pop-controller.png?v=1"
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
          onWheel={(e) => handleWheel('led', e.nativeEvent)}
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
          onWheel={(e) => handleWheel('action', e.nativeEvent)}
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
          onWheel={(e) => handleWheel('lever', e.nativeEvent)}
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
          onWheel={(e) => handleWheel('lever2', e.nativeEvent)}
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

        {/* D-Pad 1 */}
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
          onWheel={(e) => handleWheel('dpad', e.nativeEvent)}
        >
          {configMode && <span className="pctrl-zone-label">D-PAD 1</span>}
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

        {/* D-Pad 2 */}
        <div
          className={`pctrl-zone pctrl-zone-dpad ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.dpad2.top}%`,
            left: `${p.dpad2.left}%`,
            width: `${p.dpad2.size}%`,
            transform: p.dpad2.rotate ? `rotate(${p.dpad2.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('dpad2', e)}
          onTouchStart={(e) => handleDragStart('dpad2', e)}
          onWheel={(e) => handleWheel('dpad2', e.nativeEvent)}
        >
          {configMode && <span className="pctrl-zone-label">D-PAD 2</span>}
          {!configMode && <>
            {POP_DPAD_DIRS.map((dir) => (
              <PopButton
                key={dir}
                name={`p-dpad2-${dir}`}
                label={`Pop D-Pad 2 ${dir}`}
                className={`pctrl-dpad-btn pctrl-dpad-${dir}`}
                isActive={activeButtons.has(`p-dpad2-${dir}`)}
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
              name="p-dpad2-center"
              label="Pop D-Pad 2 Center"
              className="pctrl-dpad-btn pctrl-dpad-center"
              isActive={activeButtons.has('p-dpad2-center')}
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
          onWheel={(e) => handleWheel('joystick', e.nativeEvent)}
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
          onWheel={(e) => handleWheel('backBottom', e.nativeEvent)}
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
          onWheel={(e) => handleWheel('dragLever', e.nativeEvent)}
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
          onWheel={(e) => handleWheel('lever3', e.nativeEvent)}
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
          onWheel={(e) => handleWheel('toggle', e.nativeEvent)}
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
