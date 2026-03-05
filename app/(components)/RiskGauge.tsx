'use client';

import { useMemo, useState } from 'react';
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { Card } from '@/components/ui/Card';
import type { ThreatItem } from '@/lib/types';
import styles from './RiskGauge.module.css';

interface RiskGaugeProps {
  items: ThreatItem[];
  alertPulse: boolean;
  onEasterTrigger: () => void;
}

export function RiskGauge({ items, alertPulse, onEasterTrigger }: RiskGaugeProps) {
  const [mode, setMode] = useState<'AVERAGE' | 'MAX'>('AVERAGE');
  const [clicks, setClicks] = useState<number[]>([]);

  const score = useMemo(() => {
    const critical = items.filter((item) => (item.cvss ?? 0) >= 7);
    if (!critical.length) return 0;

    if (mode === 'MAX') {
      return Math.min(10, Math.max(...critical.map((item) => (item.cvss ?? 0) + (item.isKev ? 0.8 : 0))));
    }

    const weighted = critical.map((item) => (item.cvss ?? 0) * (item.isKev ? 1.2 : 1));
    return Math.min(10, weighted.reduce((sum, val) => sum + val, 0) / weighted.length);
  }, [items, mode]);

  const value = Number((score * 10).toFixed(1));

  return (
    <Card title="Risk Meter / Threat Level" className={styles.wrap}>
      <div
        className={`${styles.gaugeWrap} ${alertPulse ? styles.pulse : ''}`}
        onClick={() => {
          const now = Date.now();
          const recent = [...clicks.filter((ts) => now - ts < 3000), now];
          setClicks(recent);
          if (recent.length >= 5) {
            setClicks([]);
            onEasterTrigger();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Threat level gauge"
      >
        <ResponsiveContainer width="100%" height={210}>
          <RadialBarChart
            innerRadius="62%"
            outerRadius="90%"
            data={[{ name: 'risk', value }]}
            startAngle={210}
            endAngle={-30}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <RadialBar background dataKey="value" fill={value > 75 ? '#ff4d6d' : '#00f6ff'} cornerRadius={8} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className={styles.score}>{value}/100</div>
      </div>

      <div className={styles.controls}>
        <button className={mode === 'AVERAGE' ? styles.active : ''} onClick={() => setMode('AVERAGE')}>AVERAGE</button>
        <button className={mode === 'MAX' ? styles.active : ''} onClick={() => setMode('MAX')}>MAX</button>
      </div>
    </Card>
  );
}


