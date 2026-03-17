import { useRef } from 'react';
import { STORAGE_KEY_POP } from '../../constants';
import { ControllerProps } from '../../types';
import useControllerConfig from '../../hooks/useControllerConfig';
import useControllerDrag from '../../hooks/useControllerDrag';
import PopLever from './PopLever';
import PopDragLever from './PopDragLever';
import PopJoystick from './PopJoystick';
import PopToggleSwitch from './PopToggleSwitch';
import PopButton from './PopButton';
import './PopController.css';

const DEFAULTS = {
  // Use the latest coordinates from main, plus dpad2.
  led:        { top: 6.52, left: 69.15, size: 4.5, rotate: 0 },
  action:     { top: 22.43, left: 62.44, size: 5, rotate: 0 },
  lever:      { top: 7.14, left: 32.8, size: 17, height: 15, rotate: -24 },
  lever2:     { top: 9.45, left: 9.63, size: 18, height: 9.5, rotate: 45 },
  dpad:       { top: 13.4, left: 72.83, size: 16, rotate: 0 },
  dpad2:      { top: 34.5, left: 71.2, size: 15, rotate: 0 },
  joystick:   { top: 26.27, left: 33.36, size: 16.5, rotate: 0 },
  backBottom: { top: 63.62, left: 34.06, size: 8, rotate: 0 },
  dragLever:  { top: 40.88, left: 48.34, size: 14, height: 12, rotate: -90 },
  lever3:     { top: 9.23, left: 93.55, size: 17, height: 15, rotate: 0 },
  toggle:     { top: 11.07, left: -7.66, size: 18, rotate: -90 },
};

const POP_DPAD_DIRS = ['up', 'down', 'left', 'right'] as const;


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
                className={`pctrl-dpad2-btn pctrl-dpad2-${dir}`}
                isActive={activeButtons.has(`p-dpad2-${dir}`)}
                onButtonDown={onButtonDown}
                onButtonUp={onButtonUp}
                disabled={configMode}
              />
            ))}
            <PopButton
              name="p-dpad2-center"
              label="Pop D-Pad 2 Center"
              className="pctrl-dpad2-btn pctrl-dpad2-center"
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
