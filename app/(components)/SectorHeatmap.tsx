'use client';

import { useMemo } from 'react';
import { Card } from '@/components/ui/Card';
import type { ThreatItem, ThreatSector } from '@/lib/types';
import styles from './SectorHeatmap.module.css';

const ORDER: ThreatSector[] = ['finance', 'healthcare', 'retail', 'gov', 'tech', 'other'];

interface SectorHeatmapProps {
  items: ThreatItem[];
}

export function SectorHeatmap({ items }: SectorHeatmapProps) {
  const distribution = useMemo(() => {
    const counts = new Map<ThreatSector, number>();
    ORDER.forEach((sector) => counts.set(sector, 0));
    items.forEach((item) => {
      const key = (item.sector ?? 'other') as ThreatSector;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    const total = Math.max(1, items.length);
    return ORDER.map((sector) => ({
      sector,
      count: counts.get(sector) ?? 0,
      pct: ((counts.get(sector) ?? 0) / total) * 100
    }));
  }, [items]);

  return (
    <Card title="Sector Heatmap" className={styles.wrap}>
      <div className={styles.list}>
        {distribution.map((entry) => (
          <div key={entry.sector} className={styles.row}>
            <span className={styles.name}>{entry.sector}</span>
            <div className={styles.barTrack}>
              <div className={styles.barFill} style={{ width: `${entry.pct}%` }} />
            </div>
            <span className={styles.value}>{entry.count}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}


