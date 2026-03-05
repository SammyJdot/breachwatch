'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Sidebar } from './(components)/Sidebar';
import { Topbar } from './(components)/Topbar';
import { ThreatFeed } from './(components)/ThreatFeed';
import { RiskGauge } from './(components)/RiskGauge';
import { MapPanel } from './(components)/MapPanel';
import { Timeline } from './(components)/Timeline';
import { SectorHeatmap } from './(components)/SectorHeatmap';
import type { ThreatItem } from '@/lib/types';
import styles from './page.module.css';

const SudokuModal = dynamic(() => import('./(components)/SudokuModal').then((m) => m.SudokuModal), {
  ssr: false
});

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

export default function Page() {
  const [items, setItems] = useState<ThreatItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date().toISOString());
  const [cutoff, setCutoff] = useState<string | null>(null);
  const [alertPulse, setAlertPulse] = useState(false);
  const [showSudoku, setShowSudoku] = useState(false);
  const konamiIndex = useRef(0);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;

    const load = async () => {
      try {
        const response = await fetch('/api/v1/threats?limit=150');
        const payload = (await response.json()) as { items: ThreatItem[]; generatedAt?: string };
        const nextItems = payload.items ?? [];

        const hasAlert = nextItems.slice(0, 8).some((item) => item.isKev || (item.cvss ?? 0) >= 9);
        if (hasAlert) {
          setAlertPulse(true);
          setTimeout(() => setAlertPulse(false), 2200);
        }

        setItems(nextItems);
        setLastUpdated(payload.generatedAt ?? new Date().toISOString());
      } catch (error) {
        console.error('Failed to fetch threats', error);
      } finally {
        setIsLoading(false);
      }
    };

    load();
    timer = setInterval(load, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const expected = KONAMI[konamiIndex.current];
      if (key === expected) {
        konamiIndex.current += 1;
        if (konamiIndex.current === KONAMI.length) {
          setShowSudoku(true);
          konamiIndex.current = 0;
        }
      } else {
        konamiIndex.current = key === KONAMI[0] ? 1 : 0;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = useMemo(() => {
    if (!cutoff) return items;
    const cutoffTime = new Date(cutoff).getTime();
    return items.filter((item) => new Date(item.publishedAt).getTime() >= cutoffTime);
  }, [items, cutoff]);

  const threatScore = useMemo(() => {
    const critical = filtered.filter((item) => (item.cvss ?? 0) >= 7);
    if (!critical.length) return 0;
    return critical.reduce((sum, item) => sum + (item.cvss ?? 0), 0) / critical.length;
  }, [filtered]);

  return (
    <main className={styles.shell}>
      <Sidebar />
      <section className={styles.main}>
        <Topbar
          threatScore={threatScore}
          lastUpdated={lastUpdated}
          onCommand={(command) => {
            if (command === 'sudo access') setShowSudoku(true);
          }}
        />

        {alertPulse ? <div className={styles.alert}>CRITICAL SIGNAL DETECTED // PRIORITY PATCH WINDOW OPEN</div> : null}

        <div className={styles.grid}>
          <ThreatFeed items={filtered} />
          <RiskGauge items={filtered} alertPulse={alertPulse} onEasterTrigger={() => setShowSudoku(true)} />
          <MapPanel items={filtered} />
          <Timeline items={items} onScrub={setCutoff} />
          <SectorHeatmap items={filtered} />
        </div>

        {isLoading ? <p className={styles.loading}>Synchronizing threat telemetry...</p> : null}
      </section>

      {showSudoku ? <SudokuModal open={showSudoku} onClose={() => setShowSudoku(false)} /> : null}
    </main>
  );
}


