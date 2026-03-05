import { NextRequest, NextResponse } from 'next/server';
import { fetchCisaKev } from '@/lib/fetchers/cisa';
import { fetchHibpOrNews } from '@/lib/fetchers/hibp';
import { fetchNvdCves } from '@/lib/fetchers/nvd';
import { cacheGet, cacheSet } from '@/lib/server/cache';
import type { ThreatItem, ThreatSector } from '@/lib/types';

const TTL_MS = 5 * 60 * 1000;
const GEO_POINTS = [
  { countryCode: 'US', lat: 38.9072, lon: -77.0369 },
  { countryCode: 'DE', lat: 52.52, lon: 13.405 },
  { countryCode: 'JP', lat: 35.6764, lon: 139.65 },
  { countryCode: 'BR', lat: -15.7939, lon: -47.8828 },
  { countryCode: 'AU', lat: -33.8688, lon: 151.2093 },
  { countryCode: 'IN', lat: 28.6139, lon: 77.209 }
];

function hashIndex(text: string, max: number): number {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash % max;
}

function inferSector(text: string): ThreatSector {
  const content = text.toLowerCase();
  if (content.includes('bank') || content.includes('payment') || content.includes('finance')) return 'finance';
  if (content.includes('hospital') || content.includes('health') || content.includes('patient')) return 'healthcare';
  if (content.includes('retail') || content.includes('pos') || content.includes('commerce')) return 'retail';
  if (content.includes('gov') || content.includes('federal') || content.includes('municipal')) return 'gov';
  if (content.includes('cloud') || content.includes('identity') || content.includes('gateway')) return 'tech';
  return 'other';
}

function enrichThreat(item: ThreatItem): ThreatItem {
  const point = GEO_POINTS[hashIndex(item.id, GEO_POINTS.length)];
  const text = `${item.title} ${item.description} ${(item.affectedProducts || []).join(' ')}`;
  return {
    ...item,
    sector: item.sector ?? inferSector(text),
    geo: item.geo ?? point
  };
}

function mergeKev(nvd: ThreatItem[], kev: ThreatItem[]): ThreatItem[] {
  const kevById = new Map(kev.map((k) => [k.id, k]));
  const merged = nvd.map((item) => {
    const kevItem = kevById.get(item.id);
    if (!kevItem) return item;
    return {
      ...item,
      isKev: true,
      description: `${item.description} | KEV: ${kevItem.description}`
    };
  });

  const nvdIds = new Set(nvd.map((n) => n.id));
  const cisaOnly = kev.filter((k) => !nvdIds.has(k.id));
  return [...merged, ...cisaOnly];
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const critical = req.nextUrl.searchParams.get('critical');
  const newestParam = Number(req.nextUrl.searchParams.get('newest') ?? '0');
  const limitParam = Number(req.nextUrl.searchParams.get('limit') ?? '120');
  const minCvss = critical === '1' || critical === 'true' ? 7 : undefined;
  const selectedCount = newestParam > 0 ? newestParam : limitParam;
  const limit = Number.isFinite(selectedCount) ? Math.max(10, Math.min(300, selectedCount)) : 120;

  const cacheKey = `threats:${minCvss ?? 'all'}:${limit}`;
  const cached = cacheGet<ThreatItem[]>(cacheKey);
  if (cached) {
    return NextResponse.json({ items: cached, cached: true, generatedAt: new Date().toISOString() });
  }

  try {
    const [nvd, kev, hibpOrNews] = await Promise.all([
      fetchNvdCves(minCvss),
      fetchCisaKev(),
      fetchHibpOrNews()
    ]);

    const merged = mergeKev(nvd, kev);
    const normalized = [...merged, ...hibpOrNews]
      .map(enrichThreat)
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
      .slice(0, limit);

    cacheSet(cacheKey, normalized, TTL_MS);
    console.info(`[breachwatch] threat stream generated (${normalized.length} items)`);
    return NextResponse.json({ items: normalized, cached: false, generatedAt: new Date().toISOString() });
  } catch (error) {
    console.error('[breachwatch] /api/v1/threats failed', error);
    return NextResponse.json({ items: [], error: 'threat_fetch_failed' }, { status: 500 });
  }
}


