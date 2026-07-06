'use client';

import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { SlideOver } from '@/components/ui/SlideOver';
import { Button } from '@/components/ui/Button';
import type { ThreatItem } from '@/lib/types';
import styles from './ThreatFeed.module.css';

interface ThreatFeedProps {
  items: ThreatItem[];
}

function formatSeverity(item: ThreatItem): string {
  if (item.isKev) return 'KEV';
  return item.severity?.toUpperCase() ?? 'UNKNOWN';
}

export function ThreatFeed({ items }: ThreatFeedProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(20);

  const visibleItems = useMemo(() => items.slice(0, visibleCount), [items, visibleCount]);
  const selected = items.find((item) => item.id === openId) ?? null;

  return (
    <Card title="Live Breach Feed" className={styles.wrap}>
      <div
        className={styles.feed}
        onScroll={(event) => {
          const node = event.currentTarget;
          if (node.scrollTop + node.clientHeight >= node.scrollHeight - 40) {
            setVisibleCount((prev) => Math.min(items.length, prev + 20));
          }
        }}
      >
        {visibleItems.map((item) => (
          <button
            key={`${item.source}-${item.id}`}
            className={`${styles.item} ${item.isKev || item.severity === 'critical' || (item.cvss ?? 0) >= 9 ? styles.alert : ''}`}
            onClick={() => setOpenId(item.id)}
          >
            <div className={styles.row}>
              <strong>{item.id}</strong>
              <span className={styles.meta}>{formatSeverity(item)}</span>
            </div>
            <p>{item.title}</p>
            <div className={styles.row}>
              <span>{item.sourceName ?? item.source.toUpperCase()}</span>
              <span>{new Date(item.publishedAt).toLocaleDateString()}</span>
            </div>
          </button>
        ))}
      </div>

      <SlideOver open={!!selected} title={selected?.id ?? ''} onClose={() => setOpenId(null)}>
        {selected ? (
          <div className={styles.detail}>
            <p>{selected.description}</p>
            <p><strong>Source:</strong> {selected.sourceName ?? selected.source.toUpperCase()}</p>
            <p><strong>Severity:</strong> {formatSeverity(selected)} {selected.cvss !== null ? `(CVSS ${selected.cvss})` : ''}</p>
            <p><strong>Products:</strong> {selected.affectedProducts.join(', ') || 'Unknown'}</p>
            <p><strong>Region:</strong> {selected.geo?.countryCode ?? 'GLOBAL'}</p>
            <p><strong>KEV listed:</strong> {selected.isKev ? 'Yes' : 'No'}</p>
            <div className={styles.actions}>
              <Button onClick={() => navigator.clipboard.writeText(selected.id)}>Copy ID</Button>
              {selected.sourceUrl ? <a className={styles.linkButton} href={selected.sourceUrl} target="_blank" rel="noreferrer">Open Source</a> : null}
            </div>
          </div>
        ) : null}
      </SlideOver>
    </Card>
  );
}