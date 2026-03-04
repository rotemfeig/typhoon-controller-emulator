import { useRef, useCallback, useEffect } from 'react';
import type React from 'react';
import { getClientPos } from '../utils/client-pos';
import { TOP_MIN, TOP_MAX, LEFT_MIN, LEFT_MAX } from '../constants';
import type { PositionConfig, SnapResult } from '../types';

interface DragState {
  key: string;
  offsetX: number;
  offsetY: number;
}

interface UseControllerDragOptions {
  configMode: boolean;
  positions: PositionConfig;
  setPositions: React.Dispatch<React.SetStateAction<PositionConfig>>;
  containerRef: React.RefObject<HTMLElement>;
  calcSnap?: (key: string, next: PositionConfig, rect: DOMRect) => SnapResult;
  setGuides?: (guides: SnapResult['guides']) => void;
  wheelBehavior?: 'standard' | 'pop';
}

export default function useControllerDrag({
  configMode,
  positions,
  setPositions,
  containerRef,
  calcSnap,
  setGuides,
  wheelBehavior = 'standard',
}: UseControllerDragOptions) {
  const dragging = useRef<DragState | null>(null);
  const posRef = useRef<PositionConfig>(positions);
  posRef.current = positions;

  const handleDragStart = useCallback((key: string, e: React.MouseEvent | React.TouchEvent) => {
    if (!configMode) return;
    e.preventDefault();
    e.stopPropagation();
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const { x, y } = getClientPos(e.nativeEvent);
    const elLeft = (positions[key].left / 100) * rect.width;
    const elTop = (positions[key].top / 100) * rect.height;

    dragging.current = {
      key,
      offsetX: x - rect.left - elLeft,
      offsetY: y - rect.top - elTop,
    };
    document.body.style.cursor = 'grabbing';
  }, [configMode, positions, containerRef]);

  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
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
          top: Math.max(TOP_MIN, Math.min(TOP_MAX, newTop)),
          left: Math.max(LEFT_MIN, Math.min(LEFT_MAX, newLeft)),
        },
      };

      if (calcSnap) {
        const { snappedTop, snappedLeft, guides: g } = calcSnap(d.key, next, rect);
        if (setGuides) setGuides(g);
        setPositions({
          ...next,
          [d.key]: { ...next[d.key], top: snappedTop, left: snappedLeft },
        });
      } else {
        if (setGuides) setGuides([]);
        setPositions(next);
      }
    };

    const handleEnd = () => {
      if (dragging.current) {
        dragging.current = null;
        document.body.style.cursor = '';
        if (setGuides) setGuides([]);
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
  }, [containerRef, calcSnap, setGuides, setPositions]);

  const handleWheel = useCallback((key: string, e: WheelEvent) => {
    if (!configMode) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.5 : 0.5;
    setPositions((prev) => {
      const item = prev[key];
      if (wheelBehavior === 'pop') {
        if (item.height != null) {
          const prop = e.ctrlKey ? 'size' : 'height';
          return { ...prev, [key]: { ...item, [prop]: Math.max(2, Math.min(200, (item[prop] ?? 0) + delta)) } };
        }
        return { ...prev, [key]: { ...item, size: Math.max(2, Math.min(200, (item.size ?? 0) + delta)) } };
      }
      // standard: width items get double delta
      if (item.width !== undefined) {
        return { ...prev, [key]: { ...item, width: Math.max(2, Math.min(200, item.width + delta * 2)) } };
      }
      return { ...prev, [key]: { ...item, size: Math.max(2, Math.min(200, (item.size ?? 0) + delta)) } };
    });
  }, [configMode, wheelBehavior, setPositions]);

  return { handleDragStart, handleWheel };
}
