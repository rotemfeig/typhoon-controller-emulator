import { useState, useRef, useEffect, useCallback } from 'react';
import { LEVER_RETURN_MS } from '../../constants';
import { ButtonHandlerProps } from './types';

interface PopLeverProps extends ButtonHandlerProps {
  btnUp?: string;
  btnDown?: string;
  activeButtons: Set<string>;
}

export default function PopLever({ btnUp = 'p-lever-up', btnDown = 'p-lever-down', activeButtons, onButtonDown, onButtonUp, disabled }: PopLeverProps) {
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
