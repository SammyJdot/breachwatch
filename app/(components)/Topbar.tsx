'use client';

import { useState } from 'react';
import styles from './Topbar.module.css';

interface TopbarProps {
  threatScore: number;
  lastUpdated: string;
  onCommand: (command: string) => void;
}

export function Topbar({ threatScore, lastUpdated, onCommand }: TopbarProps) {
  const [command, setCommand] = useState('');
  const pct = Math.max(0, Math.min(100, threatScore * 10));

  return (
    <header className={styles.topbar}>
      <div className={styles.info}>
        <div
          className={styles.gauge}
          style={{
            background: `conic-gradient(${pct > 75 ? '#ff4d6d' : '#00f6ff'} ${pct}%, rgba(255,255,255,0.08) 0%)`
          }}
          aria-hidden="true"
        />
        <span className={styles.label}>Threat Level</span>
        <strong>{threatScore.toFixed(1)}</strong>
      </div>
      <div className={styles.info}>
        <span className={styles.label}>Last Updated</span>
        <strong>{new Date(lastUpdated).toLocaleString()}</strong>
      </div>
      <form
        className={styles.terminal}
        onSubmit={(event) => {
          event.preventDefault();
          onCommand(command.trim().toLowerCase());
          setCommand('');
        }}
      >
        <span>$</span>
        <input
          value={command}
          onChange={(event) => setCommand(event.target.value)}
          placeholder="type command"
          aria-label="Terminal command input"
        />
      </form>
    </header>
  );
}


