import { useState, useEffect } from 'react';
import type React from 'react';
import { safeLocalGet, safeLocalSet, safeJsonParse } from '../utils/safe-storage';
import type { PositionConfig } from '../types';

export default function useControllerConfig(
  storageKey: string,
  defaults: PositionConfig
): [PositionConfig, React.Dispatch<React.SetStateAction<PositionConfig>>] {
  const [positions, setPositions] = useState<PositionConfig>(() => loadConfig(storageKey, defaults));

  useEffect(() => {
    const handler = (e: CustomEvent) => {
      if (e.detail?.key === storageKey) setPositions(loadConfig(storageKey, defaults));
    };
    window.addEventListener('btn-config-update', handler as EventListener);
    return () => window.removeEventListener('btn-config-update', handler as EventListener);
  }, [storageKey, defaults, setPositions]);

  useEffect(() => {
    safeLocalSet(storageKey, positions);
  }, [storageKey, positions]);

  return [positions, setPositions];
}

function loadConfig(storageKey: string, defaults: PositionConfig): PositionConfig {
  const saved = safeLocalGet(storageKey);
  if (saved) {
    const parsed = safeJsonParse<PositionConfig | null>(saved, null);
    if (parsed) {
      const merged = structuredClone(defaults);
      for (const key of Object.keys(merged)) {
        if (parsed[key]) merged[key] = { ...merged[key], ...parsed[key] };
      }
      return merged;
    }
  }
  return structuredClone(defaults);
}
