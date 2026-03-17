import { useState, useRef, useEffect, useCallback } from 'react';
import { JOYSTICK_DEAD_ZONE } from '../../../constants';
import { ButtonHandlerProps } from './types';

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

export default function PopJoystick({ onButtonDown, onButtonUp, disabled }: ButtonHandlerProps) {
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
