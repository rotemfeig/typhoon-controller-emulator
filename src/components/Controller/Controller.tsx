import { useState, useRef, useCallback } from 'react';
import { calcSnaps } from '../../utils/snap';
import { STORAGE_KEY_LEFT } from '../../constants';
import { ControllerProps, SnapGuide, PositionConfig, SnapResult } from '../../types';
import useControllerConfig from '../../hooks/useControllerConfig';
import useControllerDrag from '../../hooks/useControllerDrag';
import ControllerButton from './ControllerButton';
import './Controller.css';
const DPAD_DIRECTIONS = ['up', 'down', 'left', 'right'];

const DEFAULTS = {
  push:    { top: 13.17, left: 7.16, size: 21, rotate: 0 },
  dpad:    { top: 7.55, left: 37.33, size: 24, rotate: 0 },
  action:  { top: 16.74, left: 75.31, size: 12.5, rotate: 0 },
  trigger: { top: -11.67, left: 24.33, width: 50, height: 7, rotate: 0 },
  bottom:  { top: 78.79, left: 3.6, size: 10, rotate: 0 },
};

export default function Controller({ activeButtons, onButtonDown, onButtonUp, configMode }: ControllerProps) {
  const [positions, setPositions] = useControllerConfig(STORAGE_KEY_LEFT, DEFAULTS);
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
          onWheel={(e) => handleWheel('trigger', e.nativeEvent)}
        >
          {configMode && <span className="zone-label">TRIGGER</span>}
          {!configMode && (
            <ControllerButton
              name="l-trigger"
              label="Left Trigger"
              className="btn-trigger"
              classPrefix="ctrl-btn"
              isActive={activeButtons.has('l-trigger')}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            >
              <span className="trigger-label">TRIGGER</span>
            </ControllerButton>
          )}
        </div>

        {/* Push Button */}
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
          onWheel={(e) => handleWheel('push', e.nativeEvent)}
        >
          {configMode && <span className="zone-label">PUSH</span>}
          {!configMode && (
            <ControllerButton
              name="push"
              label="Push"
              className="btn-push"
              classPrefix="ctrl-btn"
              isActive={activeButtons.has('push')}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            />
          )}
        </div>

        {/* D-Pad */}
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
          onWheel={(e) => handleWheel('dpad', e.nativeEvent)}
        >
          {configMode && <span className="zone-label">D-PAD</span>}
          {!configMode &&
            DPAD_DIRECTIONS.map((dir) => (
              <ControllerButton
                key={dir}
                name={`dpad-${dir}`}
                label={`D-Pad ${dir}`}
                className={`dpad-btn dpad-${dir}`}
                classPrefix="ctrl-btn"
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

        {/* Bottom Button */}
        <div
          className={`btn-zone zone-bottom ${configMode ? 'configuring' : ''}`}
          style={{
            top: `${p.bottom.top}%`,
            left: `${p.bottom.left}%`,
            width: `${p.bottom.size}%`,
            transform: p.bottom.rotate ? `rotate(${p.bottom.rotate}deg)` : undefined,
          }}
          onMouseDown={(e) => handleDragStart('bottom', e)}
          onTouchStart={(e) => handleDragStart('bottom', e)}
          onWheel={(e) => handleWheel('bottom', e.nativeEvent)}
        >
          {configMode && <span className="zone-label">BOTTOM</span>}
          {!configMode && (
            <ControllerButton
              name="l-reset-typhoon"
              label="Reset Typhoon"
              className="btn-bottom"
              classPrefix="ctrl-btn"
              isActive={activeButtons.has('l-reset-typhoon')}
              onButtonDown={onButtonDown}
              onButtonUp={onButtonUp}
              disabled={configMode}
            />
          )}
        </div>

        {/* Action Button */}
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
          onWheel={(e) => handleWheel('action', e.nativeEvent)}
        >
          {configMode && <span className="zone-label">ACTION</span>}
          {!configMode && (
            <ControllerButton
              name="action"
              label="Action"
              className="btn-action"
              classPrefix="ctrl-btn"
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
