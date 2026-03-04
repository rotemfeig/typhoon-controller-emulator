import { useRef, useEffect } from 'react';

export default function useKeybindListener(keybindsRef, onButtonDown, onButtonUp) {
  const pressedRef = useRef(new Set());

  useEffect(() => {
    const lookup = (keyStr) => {
      for (const [btn, val] of Object.entries(keybindsRef.current)) {
        if (val?.key?.toLowerCase() === keyStr) return { btn, mode: val.mode || 'press' };
      }
      return null;
    };

    const onKeyDown = (e) => {
      if (e._synthetic) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const match = lookup(e.key.toLowerCase());
      if (!match) return;
      if (match.mode === 'press' && !pressedRef.current.has(match.btn)) {
        e.preventDefault();
        pressedRef.current.add(match.btn);
        onButtonDown(match.btn);
      } else if (match.mode === 'release') {
        e.preventDefault();
        pressedRef.current.add(match.btn);
      }
    };

    const onKeyUp = (e) => {
      if (e._synthetic) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const match = lookup(e.key.toLowerCase());
      if (!match || !pressedRef.current.has(match.btn)) return;
      e.preventDefault();
      pressedRef.current.delete(match.btn);
      if (match.mode === 'press') {
        onButtonUp(match.btn);
      } else {
        onButtonDown(match.btn);
        setTimeout(() => onButtonUp(match.btn), 80);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [keybindsRef, onButtonDown, onButtonUp]);
}
