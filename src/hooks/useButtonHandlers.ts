import { useRef, useCallback } from 'react';

export default function useButtonHandlers(
  buttonName: string,
  onButtonDown: (name: string) => void,
  onButtonUp: (name: string) => void,
  disabled: boolean
) {
  const pressed = useRef(false);

  const down = useCallback(
    (e: { preventDefault: () => void }) => {
      if (disabled) return;
      e.preventDefault();
      if (!pressed.current) {
        pressed.current = true;
        onButtonDown(buttonName);
      }
    },
    [buttonName, onButtonDown, disabled]
  );

  const up = useCallback(
    (e: { preventDefault: () => void }) => {
      if (disabled) return;
      e.preventDefault();
      if (pressed.current) {
        pressed.current = false;
        onButtonUp(buttonName);
      }
    },
    [buttonName, onButtonUp, disabled]
  );

  return {
    onMouseDown: down,
    onMouseUp: up,
    onMouseLeave: up,
    onTouchStart: down,
    onTouchEnd: up,
    onTouchCancel: up,
  };
}
