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
            className={`${styles.item} ${item.isKev || (item.cvss ?? 0) >= 9 ? styles.alert : ''}`}
            onClick={() => setOpenId(item.id)}
          >
            <div className={styles.row}>
              <strong>{item.id}</strong>
              <span className={styles.meta}>{item.source.toUpperCase()}</span>
            </div>
            <p>{item.title}</p>
            <div className={styles.row}>
              <span>CVSS: {item.cvss ?? 'n/a'}</span>
              <span>{new Date(item.publishedAt).toLocaleDateString()}</span>
            </div>
          </button>
        ))}
      </div>

      <SlideOver open={!!selected} title={selected?.id ?? ''} onClose={() => setOpenId(null)}>
        {selected ? (
          <div className={styles.detail}>
            <p>{selected.description}</p>
            <p><strong>Products:</strong> {selected.affectedProducts.join(', ') || 'Unknown'}</p>
            <p><strong>KEV listed:</strong> {selected.isKev ? 'Yes' : 'No'}</p>
            <Button onClick={() => navigator.clipboard.writeText(selected.id)}>Copy CVE ID</Button>
          </div>
        ) : null}
      </SlideOver>
    </Card>
  );
}


