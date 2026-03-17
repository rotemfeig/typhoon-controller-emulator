import { useRef, useCallback } from 'react';
import { ButtonHandlerProps } from './types';

interface PopToggleSwitchProps extends ButtonHandlerProps {
  name: string;
  isActive: boolean;
}

export default function PopToggleSwitch({ name, isActive, onButtonDown, onButtonUp, disabled }: PopToggleSwitchProps) {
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
