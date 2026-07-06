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
import type { ThreatItem, ThreatSourceStatus } from '@/lib/types';
import styles from './page.module.css';

const SudokuModal = dynamic(() => import('./(components)/SudokuModal').then((m) => m.SudokuModal), {
  ssr: false
});

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

export default function Page() {
  const [items, setItems] = useState<ThreatItem[]>([]);
  const [sources, setSources] = useState<ThreatSourceStatus[]>([]);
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
        const response = await fetch('/api/v1/threats?limit=180');
        const payload = (await response.json()) as {
          items: ThreatItem[];
          sources?: ThreatSourceStatus[];
          generatedAt?: string;
        };
        const nextItems = payload.items ?? [];

        const hasAlert = nextItems.slice(0, 12).some((item) => item.isKev || item.severity === 'critical' || (item.cvss ?? 0) >= 9);
        if (hasAlert) {
          setAlertPulse(true);
          setTimeout(() => setAlertPulse(false), 2200);
        }

        setItems(nextItems);
        setSources(payload.sources ?? []);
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
    const critical = filtered.filter((item) => (item.cvss ?? 0) >= 7 || item.isKev || item.severity === 'critical');
    if (!critical.length) return 0;
    return critical.reduce((sum, item) => sum + (item.cvss ?? (item.severity === 'critical' ? 9 : 7)), 0) / critical.length;
  }, [filtered]);

  const liveCount = sources.reduce((sum, source) => sum + source.count, 0);
  const failingSources = sources.filter((source) => !source.ok).length;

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

        <div className={styles.sourceBar} aria-label="Live source health">
          <div className={styles.sourceSummary}>
            <strong>{liveCount}</strong>
            <span>live records</span>
          </div>
          {sources.map((source) => (
            <div key={source.name} className={`${styles.sourcePill} ${source.ok ? styles.sourceOk : styles.sourceBad}`} title={source.error ?? source.name}>
              <span>{source.name}</span>
              <strong>{source.ok ? source.count : '!'}</strong>
            </div>
          ))}
        </div>

        {alertPulse ? <div className={styles.alert}>CRITICAL LIVE SIGNAL DETECTED // PRIORITY PATCH WINDOW OPEN</div> : null}
        {failingSources ? <div className={styles.warning}>{failingSources} live source{failingSources > 1 ? 's' : ''} unavailable; showing successful feeds only.</div> : null}

        <div className={styles.grid}>
          <ThreatFeed items={filtered} />
          <RiskGauge items={filtered} alertPulse={alertPulse} onEasterTrigger={() => setShowSudoku(true)} />
          <MapPanel items={filtered} />
          <Timeline items={items} onScrub={setCutoff} />
          <SectorHeatmap items={filtered} />
        </div>

        {isLoading ? <p className={styles.loading}>Synchronizing live threat telemetry...</p> : null}
      </section>

      {showSudoku ? <SudokuModal open={showSudoku} onClose={() => setShowSudoku(false)} /> : null}
    </main>
  );
}