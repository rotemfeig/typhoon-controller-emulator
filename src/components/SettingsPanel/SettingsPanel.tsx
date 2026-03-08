import { useState, useCallback, useEffect, useMemo, ReactNode } from 'react';
import { KeybindMap, LayoutConfig, VisibilityConfig } from '../../types';
import './SettingsPanel.css';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  configMode: boolean;
  onEnterConfig: () => void;
  onResetLayout: () => void;
  visibility: VisibilityConfig;
  onToggleVisibility: (key: string) => void;
  keybinds: KeybindMap;
  onKeybindsChange: (keybinds: KeybindMap) => void;
  layout: LayoutConfig;
  onLayoutChange: (updater: (prev: LayoutConfig) => LayoutConfig) => void;
}

const BTN_CONFIG_KEYS = [
  { storageKey: 'typhoon-btn-config-v4', label: 'Left Controller Buttons' },
  { storageKey: 'typhoon-right-config-v3', label: 'Right Controller Buttons' },
  { storageKey: 'typhoon-pop-config-v1', label: 'Pop Controller Buttons' },
];

const KEYBIND_GROUPS = [
  {
    title: 'Pop Controller',
    buttons: [
      { name: 'p-action', label: 'Action' },
      { name: 'p-lever-up', label: 'Lever Up' },
      { name: 'p-lever-down', label: 'Lever Down' },
      { name: 'p-lever-right', label: 'Lever Right' },
      { name: 'p-lever-left', label: 'Lever Left' },
      { name: 'p-dpad-up', label: 'D-Pad Up' },
      { name: 'p-dpad-down', label: 'D-Pad Down' },
      { name: 'p-dpad-left', label: 'D-Pad Left' },
      { name: 'p-dpad-right', label: 'D-Pad Right' },
      { name: 'p-dpad-center', label: 'D-Pad Center' },
      { name: 'p-dpad2-up', label: 'D-Pad 2 Up' },
      { name: 'p-dpad2-down', label: 'D-Pad 2 Down' },
      { name: 'p-dpad2-left', label: 'D-Pad 2 Left' },
      { name: 'p-dpad2-right', label: 'D-Pad 2 Right' },
      { name: 'p-dpad2-center', label: 'D-Pad 2 Center' },
      { name: 'p-joy-up', label: 'Joystick Up' },
      { name: 'p-joy-down', label: 'Joystick Down' },
      { name: 'p-joy-left', label: 'Joystick Left' },
      { name: 'p-joy-right', label: 'Joystick Right' },
      { name: 'p-back-bottom', label: 'Back Bottom' },
      { name: 'p-drag-up', label: 'Drag Lever Left' },
      { name: 'p-drag-down', label: 'Drag Lever Right' },
      { name: 'p-lever3-up', label: 'Lever 3 Up' },
      { name: 'p-lever3-down', label: 'Lever 3 Down' },
      { name: 'p-toggle', label: 'Toggle Switch' },
    ],
  },
  {
    title: 'Left Controller',
    buttons: [
      { name: 'l-trigger', label: 'Trigger' },
      { name: 'push', label: 'Push' },
      { name: 'dpad-up', label: 'D-Pad Up' },
      { name: 'dpad-down', label: 'D-Pad Down' },
      { name: 'dpad-left', label: 'D-Pad Left' },
      { name: 'dpad-right', label: 'D-Pad Right' },
      { name: 'action', label: 'Action' },
      { name: 'l-reset-typhoon', label: 'Reset Typhoon' },
    ],
  },
  {
    title: 'Right Controller',
    buttons: [
      { name: 'r-trigger', label: 'Trigger' },
      { name: 'r-middle', label: 'Middle' },
    ],
  },
];

function formatKey(key: string | undefined): string {
  if (!key) return '';
  if (key === ' ') return 'Space';
  if (key.length === 1) return key.toUpperCase();
  return key;
}

const CONTROLLERS: { key: keyof VisibilityConfig; label: string }[] = [
  { key: 'pop', label: 'Pop Controller' },
  { key: 'left', label: 'Left Controller' },
  { key: 'right', label: 'Right Controller' },
];

function loadBtnConfigs() {
  return BTN_CONFIG_KEYS.map(({ storageKey, label }) => {
    let config = {};
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) config = JSON.parse(raw);
    } catch { /* ignore */ }
    return { storageKey, label, config };
  });
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function buildExportData(layout: LayoutConfig, btnGroups: BtnGroup[], keybinds: KeybindMap, visibility: VisibilityConfig) {
  return {
    controllers: Object.fromEntries(
      Object.entries(layout || {}).map(([k, v]) => [
        k, { x: round2(v.x), y: round2(v.y), scale: round2(v.scale) },
      ])
    ),
    buttonPositions: Object.fromEntries(
      btnGroups.map(({ label, config }) => [
        label,
        Object.fromEntries(
          Object.entries(config).map(([btn, pos]) => [
            btn,
            { top: round2(pos.top), left: round2(pos.left),
              ...(pos.size != null ? { size: round2(pos.size) } : {}),
              ...(pos.width != null ? { width: round2(pos.width) } : {}),
              ...(pos.height != null ? { height: round2(pos.height) } : {}),
              ...(pos.rotate != null ? { rotate: round2(pos.rotate) } : {}) },
          ])
        ),
      ])
    ),
    keybinds,
    visibility,
  };
}

interface BtnGroup {
  storageKey: string;
  label: string;
  config: Record<string, Record<string, number>>;
}

interface LayoutDataTabProps {
  layout: LayoutConfig;
  onLayoutChange: SettingsPanelProps['onLayoutChange'];
  keybinds: KeybindMap;
  visibility: VisibilityConfig;
}

function LayoutDataTab({ layout, onLayoutChange, keybinds, visibility }: LayoutDataTabProps) {
  const [btnGroups, setBtnGroups] = useState<BtnGroup[]>(loadBtnConfigs);
  const [copied, setCopied] = useState(false);

  const handleCtrlChange = useCallback((ctrl: string, prop: string, raw: string) => {
    const value = parseFloat(raw);
    if (!Number.isFinite(value)) return;
    onLayoutChange((prev) => ({
      ...prev,
      [ctrl]: { ...prev[ctrl], [prop]: value },
    }));
  }, [onLayoutChange]);

  const handleBtnChange = useCallback((groupIdx: number, btnName: string, prop: string, raw: string) => {
    const value = parseFloat(raw);
    if (!Number.isFinite(value)) return;
    setBtnGroups((prev) => {
      const updated = prev.map((g, i) => {
        if (i !== groupIdx) return g;
        const newConfig = { ...g.config, [btnName]: { ...g.config[btnName], [prop]: value } };
        localStorage.setItem(g.storageKey, JSON.stringify(newConfig));
        window.dispatchEvent(new CustomEvent('btn-config-update', { detail: { key: g.storageKey } }));
        return { ...g, config: newConfig };
      });
      return updated;
    });
  }, []);

  const allData = useMemo(
    () => buildExportData(layout, btnGroups, keybinds, visibility),
    [layout, btnGroups, keybinds, visibility]
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(allData, null, 2))
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  const CTRL_FIELDS = [
    { prop: 'x', label: 'X', step: 1 },
    { prop: 'y', label: 'Y', step: 1 },
    { prop: 'scale', label: 'Scale', step: 0.01 },
  ];

  const BTN_FIELDS = [
    { prop: 'top', label: 'Top', step: 0.5 },
    { prop: 'left', label: 'Left', step: 0.5 },
    { prop: 'size', label: 'Size', step: 0.5 },
    { prop: 'width', label: 'W', step: 0.5 },
    { prop: 'height', label: 'H', step: 0.5 },
    { prop: 'rotate', label: 'Rot', step: 1 },
  ];

  return (
    <div className="settings-data">
      <p className="settings-desc">
        Edit values directly or copy the full configuration as JSON.
      </p>

      <div className="data-sections">
        <DataSection title="Controller Positions">
          {Object.entries(layout || {}).map(([name, pos]) => (
            <div key={name} className="data-card">
              <span className="data-card-label">{name}</span>
              <div className="data-card-values">
                {CTRL_FIELDS.map((f) => (
                  <EditableValue
                    key={f.prop}
                    label={f.label}
                    value={round2((pos as unknown as Record<string, number>)[f.prop])}
                    step={f.step}
                    onChange={(v) => handleCtrlChange(name, f.prop, v)}
                  />
                ))}
              </div>
            </div>
          ))}
        </DataSection>

        {btnGroups.map((group, gi) => (
          <DataSection key={group.storageKey} title={group.label}>
            {Object.entries(group.config).map(([btn, pos]) => (
              <div key={btn} className="data-card">
                <span className="data-card-label">{btn}</span>
                <div className="data-card-values">
                  {BTN_FIELDS.filter((f) => pos[f.prop] != null).map((f) => (
                    <EditableValue
                      key={f.prop}
                      label={f.label}
                      value={round2(pos[f.prop])}
                      step={f.step}
                      onChange={(v) => handleBtnChange(gi, btn, f.prop, v)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </DataSection>
        ))}

        {Object.keys(keybinds).length > 0 && (
          <DataSection title="Keybinds (edit in Keybinds tab)">
            {Object.entries(keybinds).map(([btn, val]) => (
              <div key={btn} className="data-card data-card-inline">
                <span className="data-card-label">{btn}</span>
                <span className="data-card-val">{formatKey(val?.key)}</span>
                <span className="data-card-mode">{val?.mode || 'press'}</span>
              </div>
            ))}
          </DataSection>
        )}
      </div>

      <button className={`data-copy-btn ${copied ? 'copied' : ''}`} onClick={handleCopy}>
        {copied ? 'Copied!' : 'Copy JSON'}
      </button>
    </div>
  );
}

function DataSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="data-section">
      <h4 className="data-section-title">{title}</h4>
      <div className="data-section-body">{children}</div>
    </div>
  );
}

interface EditableValueProps {
  label: string;
  value: number;
  step: number;
  onChange: (v: string) => void;
}

function EditableValue({ label, value, step, onChange }: EditableValueProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    if (!editing) setDraft(String(value));
  }, [value, editing]);

  const commit = () => {
    setEditing(false);
    if (draft !== String(value)) onChange(draft);
  };

  if (editing) {
    return (
      <span className="data-val-chip editing">
        <span className="data-val-label">{label}</span>
        <input
          className="data-val-input"
          type="number"
          step={step}
          value={draft}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') { setEditing(false); setDraft(String(value)); }
          }}
        />
      </span>
    );
  }

  return (
    <span className="data-val-chip clickable" onClick={() => setEditing(true)} title="Click to edit">
      <span className="data-val-label">{label}</span>
      <span className="data-val-num">{value}</span>
    </span>
  );
}

export default function SettingsPanel({
  isOpen,
  onClose,
  configMode,
  onEnterConfig,
  onResetLayout,
  visibility,
  onToggleVisibility,
  keybinds,
  onKeybindsChange,
  layout,
  onLayoutChange,
}: SettingsPanelProps) {
  const [tab, setTab] = useState('configure');
  const [listening, setListening] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleKeyCapture = useCallback((e: KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      setListening(null);
      return;
    }
    if (onKeybindsChange && listening !== null) {
      onKeybindsChange({
        ...keybinds,
        [listening]: { key: e.key, mode: keybinds[listening]?.mode || 'press' },
      });
    }
    setListening(null);
  }, [listening, keybinds, onKeybindsChange]);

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
          <button
            className={`settings-tab ${tab === 'data' ? 'active' : ''}`}
            onClick={() => setTab('data')}
          >
            Layout Data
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
              {KEYBIND_GROUPS.map((group) => (
                <div key={group.title} className="keybind-group">
                  <h4 className="keybind-group-title">{group.title}</h4>
                  <div className="keybind-list">
                    <div className="keybind-header">
                      <span className="keybind-col-label">Button</span>
                      <span className="keybind-col-label">Key</span>
                      <span className="keybind-col-spacer" />
                    </div>
                    {group.buttons.map((btn) => {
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
                              : formatKey(bind?.key) || '\u2014'}
                          </button>
                          {bind?.key ? (
                            <button
                              className="keybind-clear"
                              onClick={() => {
                                if (!onKeybindsChange) return;
                                const next = { ...keybinds };
                                delete next[btn.name];
                                onKeybindsChange(next);
                              }}
                              aria-label="Clear"
                            >
                              {'\u00d7'}
                            </button>
                          ) : (
                            <span className="keybind-clear-spacer" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              <button
                className="keybind-reset-all"
                onClick={() => setShowResetConfirm(true)}
              >
                Reset All Keybinds
              </button>

              {showResetConfirm && (
                <div className="confirm-overlay" onClick={() => setShowResetConfirm(false)}>
                  <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
                    <p className="confirm-message">Are you sure you want to reset all keybinds?</p>
                    <p className="confirm-sub">This cannot be undone.</p>
                    <div className="confirm-actions">
                      <button
                        className="confirm-btn confirm-btn-cancel"
                        onClick={() => setShowResetConfirm(false)}
                      >
                        Cancel
                      </button>
                      <button
                        className="confirm-btn confirm-btn-confirm"
                        onClick={() => {
                          if (onKeybindsChange) onKeybindsChange({});
                          setShowResetConfirm(false);
                        }}
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'data' && (
            <LayoutDataTab
              layout={layout}
              onLayoutChange={onLayoutChange}
              keybinds={keybinds}
              visibility={visibility}
            />
          )}
        </div>
      </div>
    </div>
  );
}
