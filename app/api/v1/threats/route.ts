import { NextRequest, NextResponse } from 'next/server';
import { fetchGlobalAdvisories } from '@/lib/fetchers/advisories';
import { fetchCisaKev } from '@/lib/fetchers/cisa';
import { fetchGithubAdvisories } from '@/lib/fetchers/github';
import { fetchHibpBreaches } from '@/lib/fetchers/hibp';
import { fetchNvdCves } from '@/lib/fetchers/nvd';
import { cacheGet, cacheSet } from '@/lib/server/cache';
import type { ThreatItem, ThreatSector, ThreatSourceStatus } from '@/lib/types';

const TTL_MS = 5 * 60 * 1000;

function inferSector(text: string): ThreatSector {
  const content = text.toLowerCase();
  if (content.includes('bank') || content.includes('payment') || content.includes('finance') || content.includes('crypto')) return 'finance';
  if (content.includes('hospital') || content.includes('health') || content.includes('patient') || content.includes('medical')) return 'healthcare';
  if (content.includes('retail') || content.includes('pos') || content.includes('commerce') || content.includes('shop')) return 'retail';
  if (content.includes('gov') || content.includes('federal') || content.includes('municipal') || content.includes('public sector')) return 'gov';
  if (content.includes('cloud') || content.includes('identity') || content.includes('gateway') || content.includes('software') || content.includes('linux') || content.includes('windows')) return 'tech';
  return 'other';
}

function enrichThreat(item: ThreatItem): ThreatItem {
  const text = `${item.title} ${item.description} ${(item.affectedProducts || []).join(' ')}`;
  return {
    ...item,
    sector: item.sector ?? inferSector(text),
    geo: item.geo ?? { countryCode: 'GLOBAL', lat: 20, lon: 0 },
    sourceName: item.sourceName ?? item.source.toUpperCase(),
    severity: item.severity ?? severityFromThreat(item)
  };
}

function severityFromThreat(item: ThreatItem): ThreatItem['severity'] {
  if (item.isKev || (item.cvss ?? 0) >= 9) return 'critical';
  if ((item.cvss ?? 0) >= 7) return 'high';
  if ((item.cvss ?? 0) >= 4) return 'medium';
  if (typeof item.cvss === 'number') return 'low';
  return 'unknown';
}

function mergeKev(nvd: ThreatItem[], kev: ThreatItem[]): ThreatItem[] {
  const kevById = new Map(kev.map((k) => [k.id, k]));
  const merged = nvd.map((item) => {
    const kevItem = kevById.get(item.id);
    if (!kevItem) return item;
    return {
      ...item,
      isKev: true,
      sourceName: `${item.sourceName ?? 'NVD'} + CISA KEV`,
      description: `${item.description} | KEV: ${kevItem.description}`,
      severity: 'critical' as const
    };
  });

  const nvdIds = new Set(nvd.map((n) => n.id));
  const cisaOnly = kev.filter((k) => !nvdIds.has(k.id));
  return [...merged, ...cisaOnly];
}

function dedupe(items: ThreatItem[]): ThreatItem[] {
  const seen = new Map<string, ThreatItem>();
  for (const item of items) {
    const key = item.id.toLowerCase();
    const existing = seen.get(key);
    if (!existing) {
      seen.set(key, item);
      continue;
    }

    seen.set(key, {
      ...existing,
      isKev: existing.isKev || item.isKev,
      cvss: Math.max(existing.cvss ?? 0, item.cvss ?? 0) || existing.cvss || item.cvss,
      affectedProducts: Array.from(new Set([...existing.affectedProducts, ...item.affectedProducts])).slice(0, 8),
      sourceName: existing.sourceName === item.sourceName ? existing.sourceName : `${existing.sourceName ?? existing.source} + ${item.sourceName ?? item.source}`,
      sourceUrl: existing.sourceUrl ?? item.sourceUrl,
      severity: existing.severity === 'critical' || item.severity === 'critical' ? 'critical' : existing.severity ?? item.severity
    });
  }
  return Array.from(seen.values());
}

async function capture(name: string, fetcher: () => Promise<ThreatItem[]>): Promise<{ items: ThreatItem[]; status: ThreatSourceStatus }> {
  try {
    const items = await fetcher();
    return { items, status: { name, ok: true, count: items.length, live: true } };
  } catch (error) {
    console.error(`[breachwatch] ${name} fetch failed`, error);
    return {
      items: [],
      status: {
        name,
        ok: false,
        count: 0,
        live: true,
        error: error instanceof Error ? error.message : 'unknown_error'
      }
    };
  }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const critical = req.nextUrl.searchParams.get('critical');
  const newestParam = Number(req.nextUrl.searchParams.get('newest') ?? '0');
  const limitParam = Number(req.nextUrl.searchParams.get('limit') ?? '160');
  const minCvss = critical === '1' || critical === 'true' ? 7 : undefined;
  const selectedCount = newestParam > 0 ? newestParam : limitParam;
  const limit = Number.isFinite(selectedCount) ? Math.max(10, Math.min(400, selectedCount)) : 160;

  const cacheKey = `threats-live:${minCvss ?? 'all'}:${limit}`;
  const cached = cacheGet<{ items: ThreatItem[]; sources: ThreatSourceStatus[] }>(cacheKey);
  if (cached) {
    return NextResponse.json({ ...cached, cached: true, generatedAt: new Date().toISOString() });
  }

  const [nvdResult, kevResult, githubResult, advisoryResult, hibpResult] = await Promise.all([
    capture('NVD CVE', () => fetchNvdCves(minCvss)),
    capture('CISA KEV', fetchCisaKev),
    capture('GitHub Security Advisories', fetchGithubAdvisories),
    capture('Global Advisory RSS', fetchGlobalAdvisories),
    capture('Have I Been Pwned', fetchHibpBreaches)
  ]);

  const merged = mergeKev(nvdResult.items, kevResult.items);
  const normalized = dedupe([...merged, ...githubResult.items, ...advisoryResult.items, ...hibpResult.items])
    .map(enrichThreat)
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, limit);

  const payload = {
    items: normalized,
    sources: [nvdResult.status, kevResult.status, githubResult.status, advisoryResult.status, hibpResult.status]
  };

  cacheSet(cacheKey, payload, TTL_MS);
  console.info(`[breachwatch] live threat stream generated (${normalized.length} items)`);
  return NextResponse.json({ ...payload, cached: false, generatedAt: new Date().toISOString() });
}