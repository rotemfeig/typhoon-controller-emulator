import React from 'react';
import useButtonHandlers from '../../../../hooks/useButtonHandlers';
import { ButtonPosition } from '../../../../types';
import './TriggerButton.css';

interface TriggerButtonProps {
  side: 'left' | 'right';
  configMode?: boolean;
  position: ButtonPosition;
  isActive: boolean;
  onDragStart: (e: any) => void;
  onWheel: (e: any) => void;
  onButtonDown: (name: string) => void;
  onButtonUp: (name: string) => void;
}

export default function TriggerButton({
  side,
  configMode,
  position,
  isActive,
  onDragStart,
  onWheel,
  onButtonDown,
  onButtonUp,
}: TriggerButtonProps) {
  const name = side === 'left' ? 'l-trigger' : 'r-trigger';
  const label = side === 'left' ? 'Left Trigger' : 'Right Trigger';

  const handlers = useButtonHandlers(name, onButtonDown, onButtonUp, !!configMode);

  return (
    <div
      className={`trigger-zone-wrapper ${configMode ? 'configuring' : ''}`}
      style={{
        top: `${position.top}%`,
        left: `${position.left}%`,
        transform: position.rotate ? `rotate(${position.rotate}deg)` : undefined,
      }}
      onMouseDown={onDragStart}
      onTouchStart={onDragStart}
      onWheel={onWheel}
    >
      {configMode && <span className="trigger-zone-label">TRIGGER</span>}
      {!configMode && (
        <button
          className={`trigger-btn-shared ${isActive ? 'active' : ''}`}
          aria-label={label}
          disabled={configMode}
          {...handlers}
        >
          <span className="trigger-btn-label-shared">TRIGGER</span>
        </button>
      )}
    </div>
  );
}
