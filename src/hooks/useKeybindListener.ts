import { useRef, useEffect } from 'react';
import type React from 'react';
import type { KeybindMap } from '../types';

interface KeybindMatch {
  btn: string;
  mode: string;
}

export default function useKeybindListener(
  keybindsRef: React.RefObject<KeybindMap>,
  onButtonDown: (name: string) => void,
  onButtonUp: (name: string) => void
): void {
  const pressedRef = useRef(new Set<string>());

  useEffect(() => {
    const lookup = (keyStr: string): KeybindMatch | null => {
      for (const [btn, val] of Object.entries(keybindsRef.current ?? {})) {
        if (val?.key?.toLowerCase() === keyStr) return { btn, mode: val.mode || 'press' };
      }
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e as KeyboardEvent & { _synthetic?: boolean })._synthetic) return;
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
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

    const onKeyUp = (e: KeyboardEvent) => {
      if ((e as KeyboardEvent & { _synthetic?: boolean })._synthetic) return;
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;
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
      for (const btn of pressedRef.current) {
        onButtonUp(btn);
      }
      pressedRef.current.clear();
    };
  }, [keybindsRef, onButtonDown, onButtonUp]);
}
