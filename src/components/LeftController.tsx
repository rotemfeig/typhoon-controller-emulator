import { useState, useRef, useCallback } from 'react';
import { calcSnaps } from '../utils/snap';
import { STORAGE_KEY_RIGHT } from '../constants';
import { ControllerProps, SnapGuide, PositionConfig, SnapResult } from '../types';
import useControllerConfig from '../hooks/useControllerConfig';
import useControllerDrag from '../hooks/useControllerDrag';
import ControllerButton from './ControllerButton';
import './LeftController.css';

const DEFAULTS = {
  middle:  { top: 2.1194485224279935, left: 32.769230769230774, size: 35, rotate: 0 },
  trigger: { top: -7.735879769525504, left: 25, width: 50, height: 4, rotate: 0 },
};

export default function LeftController({ activeButtons, onButtonDown, onButtonUp, configMode }: ControllerProps) {
  const [positions, setPositions] = useControllerConfig(STORAGE_KEY_RIGHT, DEFAULTS);
  const [guides, setGuides] = useState<SnapGuide[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const calcSnap = useCallback((key: string, next: PositionConfig, rect: DOMRect): SnapResult => {
    if (key === 'trigger') return calcSnaps(key, next, rect);
    return { snappedTop: next[key].top, snappedLeft: next[key].left, guides: [] };
  }, []);

  const { handleDragStart, handleWheel } = useControllerDrag({
    configMode, positions, setPositions, containerRef,
    calcSnap, setGuides,
  });

  const p = positions;

  return (
    <div className="lctrl-wrapper">
      <div className="lctrl-container" ref={containerRef}>
        <img
          src="./right-controller.png?v=4"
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
          onWheel={(e) => handleWheel('trigger', e.nativeEvent)}
        >
          {configMode && <span className="lctrl-zone-label">TRIGGER</span>}
          {!configMode && (
            <ControllerButton
              name="r-trigger"
              label="Right Trigger"
              className="lctrl-btn-trigger"
              classPrefix="lctrl-btn"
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
          onWheel={(e) => handleWheel('middle', e.nativeEvent)}
        >
          {configMode && <span className="lctrl-zone-label">MIDDLE</span>}
          {!configMode && (
            <ControllerButton
              name="r-middle"
              label="Right Middle"
              className="lctrl-btn-middle"
              classPrefix="lctrl-btn"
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
