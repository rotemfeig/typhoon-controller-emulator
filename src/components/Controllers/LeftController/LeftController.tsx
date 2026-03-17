import { useState, useRef, useCallback } from 'react';
import { calcSnaps } from '../../utils/snap';
import { STORAGE_KEY_RIGHT } from '../../constants';
import { ControllerProps, SnapGuide, PositionConfig, SnapResult } from '../../types';
import useControllerConfig from '../../hooks/useControllerConfig';
import useControllerDrag from '../../hooks/useControllerDrag';
import ControllerButton from '../Buttons/ControllerButton';
import TriggerButton from '../TriggerButton/TriggerButton';
import './LeftController.css';

const DEFAULTS = {
  middle:  { top: 1.45, left: 30.79, size: 38.5, rotate: 0 },
  trigger: { top: -11.5, left: 25, width: 50, height: 7, rotate: 0 },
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
        <TriggerButton
          side="right"
          configMode={configMode}
          position={p.trigger}
          isActive={activeButtons.has('r-trigger')}
          onDragStart={(e) => handleDragStart('trigger', e)}
          onWheel={(e) => handleWheel('trigger', e.nativeEvent)}
          onButtonDown={onButtonDown}
          onButtonUp={onButtonUp}
        />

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
