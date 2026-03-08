import type { CSSProperties } from 'react';
import './StatusPanel.css';

interface LogEntry {
  id: number;
  time: number;
  action: string;
  button: string;
}

interface StatusPanelProps {
  activeButtons: Set<string>;
  log: LogEntry[];
}

const ALL_BUTTONS = [
  { name: 'p-action', label: 'P ACT', color: '#ff4444' },
  { name: 'p-lever-up', label: 'P LV▲', color: '#66aadd' },
  { name: 'p-lever-down', label: 'P LV▼', color: '#66aadd' },
  { name: 'p-lever-right', label: 'P LV►', color: '#66ccaa' },
  { name: 'p-lever-left', label: 'P LV◄', color: '#66ccaa' },
  { name: 'p-dpad-up', label: 'P ▲', color: '#aa88dd' },
  { name: 'p-dpad-down', label: 'P ▼', color: '#aa88dd' },
  { name: 'p-dpad-left', label: 'P ◄', color: '#aa88dd' },
  { name: 'p-dpad-right', label: 'P ►', color: '#aa88dd' },
  { name: 'p-dpad-center', label: 'P ●', color: '#aa88dd' },
  { name: 'p-dpad2-up', label: 'P2 ▲', color: '#aa88dd' },
  { name: 'p-dpad2-down', label: 'P2 ▼', color: '#aa88dd' },
  { name: 'p-dpad2-left', label: 'P2 ◄', color: '#aa88dd' },
  { name: 'p-dpad2-right', label: 'P2 ►', color: '#aa88dd' },
  { name: 'p-dpad2-center', label: 'P2 ●', color: '#aa88dd' },
  { name: 'p-joy-up', label: 'PJ ▲', color: '#55cc88' },
  { name: 'p-joy-down', label: 'PJ ▼', color: '#55cc88' },
  { name: 'p-joy-left', label: 'PJ ◄', color: '#55cc88' },
  { name: 'p-joy-right', label: 'PJ ►', color: '#55cc88' },
  { name: 'p-back-bottom', label: 'P BB', color: '#888899' },
  { name: 'p-drag-up', label: 'PD ◄', color: '#77aacc' },
  { name: 'p-drag-down', label: 'PD ►', color: '#77aacc' },
  { name: 'p-lever3-up', label: 'PL3▲', color: '#cc88aa' },
  { name: 'p-lever3-down', label: 'PL3▼', color: '#cc88aa' },
  { name: 'p-toggle', label: 'P TGL', color: '#55dd77' },
  { name: 'l-trigger', label: 'L TRIG', color: '#aaaacc' },
  { name: 'push', label: 'L PUSH', color: '#8888aa' },
  { name: 'dpad-up', label: '▲', color: '#ddaa44' },
  { name: 'dpad-down', label: '▼', color: '#ddaa44' },
  { name: 'dpad-left', label: '◄', color: '#ddaa44' },
  { name: 'dpad-right', label: '►', color: '#ddaa44' },
  { name: 'action', label: 'L ACT', color: '#ff4444' },
  { name: 'l-reset-typhoon', label: 'L RST', color: '#ccccdd' },
  { name: 'r-trigger', label: 'R TRIG', color: '#aaaacc' },
  { name: 'r-middle', label: 'R MID', color: '#8888aa' },
];

export default function StatusPanel({ activeButtons, log }: StatusPanelProps) {
  return (
    <div className="status-panel">
      <div className="status-section">
        <h3 className="status-heading">Button State</h3>
        <div className="indicator-grid">
          {ALL_BUTTONS.map((btn) => {
            const isOn = activeButtons.has(btn.name);
            return (
              <div key={btn.name} className={`indicator ${isOn ? 'on' : ''}`}>
                <span
                  className="indicator-led"
                  style={{
                    '--led-color': btn.color,
                    background: isOn ? btn.color : 'rgba(255,255,255,0.06)',
                    boxShadow: isOn ? `0 0 10px ${btn.color}88, 0 0 20px ${btn.color}44` : 'none',
                  } as CSSProperties & Record<string, string>}
                />
                <span className="indicator-label">{btn.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="status-section">
        <h3 className="status-heading">Event Log</h3>
        <div className="log-container">
          {log.length === 0 && (
            <p className="log-empty">Press any button to see events...</p>
          )}
          {log.map((entry) => {
            const btnInfo = ALL_BUTTONS.find((b) => b.name === entry.button);
            const displayName = btnInfo ? btnInfo.label : entry.button;
            return (
              <div key={entry.id} className={`log-entry log-${entry.action}`}>
                <span className="log-time">
                  {new Date(entry.time).toLocaleTimeString('en-US', {
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    fractionalSecondDigits: 3,
                  } as Intl.DateTimeFormatOptions)}
                </span>
                <span className={`log-badge ${entry.action}`}>
                  {entry.action === 'press' ? '↓' : '↑'}
                </span>
                <span className="log-button">{displayName}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
