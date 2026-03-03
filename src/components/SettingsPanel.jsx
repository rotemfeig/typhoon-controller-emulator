import { useState, useCallback, useEffect, useRef } from 'react';
import './SettingsPanel.css';

const KEYBINDS_KEY = 'typhoon-keybinds-v2';

const ALL_BUTTONS = [
  { name: 'l-trigger', label: 'Left Trigger' },
  { name: 'push', label: 'Left Push' },
  { name: 'dpad-up', label: 'D-Pad Up' },
  { name: 'dpad-down', label: 'D-Pad Down' },
  { name: 'dpad-left', label: 'D-Pad Left' },
  { name: 'dpad-right', label: 'D-Pad Right' },
  { name: 'action', label: 'Left Action' },
  { name: 'r-trigger', label: 'Right Trigger' },
  { name: 'r-middle', label: 'Right Middle' },
  { name: 'p-action', label: 'Pop Action' },
];

function loadKeybinds() {
  try {
    const saved = localStorage.getItem(KEYBINDS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const out = {};
      for (const [btn, val] of Object.entries(parsed)) {
        if (typeof val === 'string') {
          out[btn] = { key: val, mode: 'press' };
        } else if (val && val.key) {
          out[btn] = { key: val.key, mode: val.mode || 'press' };
        }
      }
      return out;
    }
  } catch { /* ignore */ }
  return {};
}

function saveKeybinds(binds) {
  localStorage.setItem(KEYBINDS_KEY, JSON.stringify(binds));
}

function formatKey(key) {
  if (!key) return '';
  if (key === ' ') return 'Space';
  if (key.length === 1) return key.toUpperCase();
  return key;
}

export function useKeybindListener(onButtonDown, onButtonUp) {
  const bindsRef = useRef(loadKeybinds());
  const pressedRef = useRef(new Set());

  const updateBinds = useCallback((newBinds) => {
    bindsRef.current = newBinds;
  }, []);

  useEffect(() => {
    const lookup = (keyStr) => {
      for (const [btn, val] of Object.entries(bindsRef.current)) {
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
  }, [onButtonDown, onButtonUp]);

  return { updateBinds, bindsRef };
}

const CONTROLLERS = [
  { key: 'pop', label: 'Pop Controller' },
  { key: 'left', label: 'Left Controller' },
  { key: 'right', label: 'Right Controller' },
];

export default function SettingsPanel({
  isOpen,
  onClose,
  configMode,
  onEnterConfig,
  onResetLayout,
  visibility,
  onToggleVisibility,
  onKeybindsChange,
}) {
  const [tab, setTab] = useState('configure');
  const [keybinds, setKeybinds] = useState(loadKeybinds);
  const [listening, setListening] = useState(null);

  useEffect(() => {
    saveKeybinds(keybinds);
    if (onKeybindsChange) onKeybindsChange(keybinds);
  }, [keybinds, onKeybindsChange]);

  const handleKeyCapture = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      setListening(null);
      return;
    }
    setKeybinds((prev) => ({
      ...prev,
      [listening]: { key: e.key, mode: prev[listening]?.mode || 'press' },
    }));
    setListening(null);
  }, [listening]);

  useEffect(() => {
    if (listening === null) return;
    window.addEventListener('keydown', handleKeyCapture, true);
    return () => window.removeEventListener('keydown', handleKeyCapture, true);
  }, [listening, handleKeyCapture]);

  if (!isOpen) return null;

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2 className="settings-title">Settings</h2>
          <button className="settings-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="settings-tabs">
          <button
            className={`settings-tab ${tab === 'configure' ? 'active' : ''}`}
            onClick={() => setTab('configure')}
          >
            Configure
          </button>
          <button
            className={`settings-tab ${tab === 'keybinds' ? 'active' : ''}`}
            onClick={() => setTab('keybinds')}
          >
            Keybinds
          </button>
        </div>

        <div className="settings-body">
          {tab === 'configure' && (
            <div className="settings-configure">
              <p className="settings-desc">
                Toggle layout configuration mode to drag and resize buttons and controllers.
              </p>
              <div className="settings-row">
                <span className="settings-label">Edit Layout</span>
                <button
                  className="settings-toggle-btn"
                  onClick={onEnterConfig}
                >
                  Configure
                </button>
              </div>
              <div className="settings-row">
                <span className="settings-label">Reset Layout</span>
                <button className="settings-reset-btn" onClick={onResetLayout}>
                  Reset to Default
                </button>
              </div>

              <div className="settings-section-divider" />
              <h3 className="settings-section-title">Visible Controllers</h3>
              <p className="settings-desc settings-desc-small">
                Choose which controllers are displayed on screen.
              </p>
              <div className="ctrl-visibility-list">
                {CONTROLLERS.map((ctrl) => {
                  const isOn = visibility?.[ctrl.key] !== false;
                  return (
                    <div key={ctrl.key} className="ctrl-visibility-row">
                      <span className="ctrl-visibility-label">{ctrl.label}</span>
                      <button
                        className={`ctrl-visibility-switch ${isOn ? 'on' : ''}`}
                        onClick={() => onToggleVisibility(ctrl.key)}
                        aria-label={`Toggle ${ctrl.label}`}
                      >
                        <span className="ctrl-visibility-knob" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'keybinds' && (
            <div className="settings-keybinds">
              <p className="settings-desc">
                Click a key slot and press any key to bind it. Press <kbd>Esc</kbd> to cancel.
              </p>
              <div className="keybind-list">
                <div className="keybind-header">
                  <span className="keybind-col-label">Button</span>
                  <span className="keybind-col-label">Key</span>
                  <span className="keybind-col-label">Trigger</span>
                  <span className="keybind-col-spacer" />
                </div>
                {ALL_BUTTONS.map((btn) => {
                  const bind = keybinds[btn.name];
                  return (
                    <div key={btn.name} className="keybind-row">
                      <span className="keybind-label">{btn.label}</span>
                      <button
                        className={`keybind-key ${listening === btn.name ? 'listening' : ''}`}
                        onClick={() => setListening(btn.name)}
                      >
                        {listening === btn.name
                          ? 'Press a key...'
                          : formatKey(bind?.key) || '—'}
                      </button>
                      <button
                        className={`keybind-mode ${!bind?.key ? 'disabled' : ''}`}
                        disabled={!bind?.key}
                        onClick={() => {
                          if (!bind?.key) return;
                          setKeybinds((prev) => ({
                            ...prev,
                            [btn.name]: {
                              ...prev[btn.name],
                              mode: prev[btn.name]?.mode === 'release' ? 'press' : 'release',
                            },
                          }));
                        }}
                      >
                        {bind?.mode === 'release' ? 'Release' : 'Press'}
                      </button>
                      {bind?.key ? (
                        <button
                          className="keybind-clear"
                          onClick={() =>
                            setKeybinds((prev) => {
                              const next = { ...prev };
                              delete next[btn.name];
                              return next;
                            })
                          }
                          aria-label="Clear"
                        >
                          ×
                        </button>
                      ) : (
                        <span className="keybind-clear-spacer" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
