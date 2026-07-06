'use client';

import dynamic from 'next/dynamic';
import { Card } from '@/components/ui/Card';
import type { ThreatItem } from '@/lib/types';

const LeafletCanvas = dynamic(() => import('./_LeafletCanvas').then((m) => m.LeafletCanvas), {
  ssr: false,
  loading: () => <div style={{ minHeight: 280 }}>Loading map...</div>
});

interface MapPanelProps {
  items: ThreatItem[];
}

export function MapPanel({ items }: MapPanelProps) {
  return (
    <Card title="Live Global Map">
      <LeafletCanvas items={items} />
    </Card>
  );
}


