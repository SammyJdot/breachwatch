'use client';

import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import type { ThreatItem, TimelinePoint } from '@/lib/types';
import styles from './Timeline.module.css';

interface TimelineProps {
  items: ThreatItem[];
  onScrub: (cutoffIso: string) => void;
}

function groupByDate(items: ThreatItem[]): TimelinePoint[] {
  const map = new Map<string, number>();
  items.forEach((item) => {
    const key = item.publishedAt.slice(0, 10);
    map.set(key, (map.get(key) ?? 0) + 1);
  });
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([label, count]) => ({ label, count }));
}

export function Timeline({ items, onScrub }: TimelineProps) {
  const points = useMemo(() => groupByDate(items), [items]);
  const [index, setIndex] = useState(() => Math.max(0, points.length - 1));

  const maxIndex = Math.max(0, points.length - 1);
  const effectiveIndex = Math.min(index, maxIndex);
  const selected = points[effectiveIndex];

  return (
    <Card title="Timeline View" className={styles.wrap}>
      <div className={styles.chart}>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={points}>
            <XAxis dataKey="label" hide />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Area type="monotone" dataKey="count" stroke="#00f6ff" fill="rgba(0,246,255,0.2)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <label className={styles.scrubLabel} htmlFor="timeline-scrub">
        Time scrub: {selected?.label ?? 'n/a'}
      </label>
      <input
        id="timeline-scrub"
        className={styles.scrub}
        type="range"
        min={0}
        max={maxIndex}
        value={effectiveIndex}
        onChange={(event) => {
          const next = Number(event.target.value);
          setIndex(next);
          const point = points[next];
          if (point) onScrub(`${point.label}T00:00:00.000Z`);
        }}
      />
    </Card>
  );
}


