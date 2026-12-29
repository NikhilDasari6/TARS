import React, { useMemo } from 'react';
import {
  renderCompactCells,
  renderKinematicCells,
  type StyledCell,
} from '@antigravity/mascot-cli';
import {
  getStatusQuip,
  STATE_METADATA,
  type MascotPose,
  type ThemeId,
} from '@antigravity/mascot-core';

interface TerminalPreviewProps {
  pose: MascotPose;
  theme: ThemeId;
  name: string;
  humor: number;
  mode: 'compact' | 'hd';
  onModeChange: (mode: 'compact' | 'hd') => void;
}

function renderRowSpans(row: StyledCell[], rowIdx: number) {
  // Group contiguous cells with identical fg/bg for crisp fast DOM rendering
  const runs: { text: string; fg?: string; bg?: string }[] = [];
  for (const cell of row) {
    const prev = runs[runs.length - 1];
    if (prev && prev.fg === cell.fg && prev.bg === cell.bg) {
      prev.text += cell.ch;
    } else {
      runs.push({ text: cell.ch, fg: cell.fg, bg: cell.bg });
    }
  }
  return (
    <div key={rowIdx} style={{ whiteSpace: 'pre' }}>
      {runs.map((r, i) => (
        <span key={i} style={{ color: r.fg, backgroundColor: r.bg }}>
          {r.text}
        </span>
      ))}
    </div>
  );
}

export const TerminalPreview: React.FC<TerminalPreviewProps> = ({
  pose,
  theme,
  name,
  humor,
  mode,
  onModeChange,
}) => {
  const cells = useMemo(() => {
    if (mode === 'compact') {
      return renderCompactCells(pose.state, Math.floor(pose.time * 2.4), { theme });
    }
    return renderKinematicCells(pose, { theme, cols: 34, rows: 15 });
  }, [pose, theme, mode]);

  const quip = getStatusQuip(pose.state, humor);

  return (
    <div className="terminal-box">
      <div className="terminal-chrome">
        <div className="term-dots">
          <span style={{ background: '#fb7185' }} />
          <span style={{ background: '#fbbf24' }} />
          <span style={{ background: '#34d399' }} />
        </div>
        <span>ag-mascot preview --state {pose.state} --mode {mode}</span>
        <div className="pill-toggle">
          <button
            type="button"
            className={mode === 'compact' ? 'active' : ''}
            onClick={() => onModeChange('compact')}
          >
            Clawd Compact
          </button>
          <button
            type="button"
            className={mode === 'hd' ? 'active' : ''}
            onClick={() => onModeChange('hd')}
          >
            HD Half-Block
          </button>
        </div>
      </div>
      <div className="terminal-pre">
        {cells.map((row, idx) => renderRowSpans(row, idx))}
        <div style={{ marginTop: 10, color: '#94a3b8', fontSize: 11, textAlign: 'center' }}>
          <span style={{ color: '#67e8f9', fontWeight: 700 }}>[{name}]</span>{' '}
          {STATE_METADATA[pose.state].shortLabel} · {quip}
        </div>
      </div>
    </div>
  );
};
