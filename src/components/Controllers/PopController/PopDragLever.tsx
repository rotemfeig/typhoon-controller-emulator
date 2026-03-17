import { useState, useRef, useEffect, useCallback } from 'react';
import { DRAG_DEAD_ZONE, DRAG_FULL_PX } from '../../constants';
import { ButtonHandlerProps } from './types';

export default function PopDragLever({ onButtonDown, onButtonUp, disabled }: ButtonHandlerProps) {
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
