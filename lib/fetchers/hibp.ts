import hibpMock from '@/data/mock/hibp.json';
import newsMock from '@/data/mock/news.json';
import type { HibpBreachItem, ThreatItem } from '@/lib/types';
import { fetchWithBackoff } from '@/lib/server/http';

function mockNews(): ThreatItem[] {
  return newsMock as ThreatItem[];
}

function toThreat(item: HibpBreachItem): ThreatItem {
  return {
    id: `HIBP-${item.Name}`,
    source: 'hibp',
    title: item.Title,
    description: item.Description.replace(/<[^>]*>/g, ''),
    cvss: null,
    publishedAt: new Date(item.BreachDate).toISOString(),
    isKev: false,
    affectedProducts: item.DataClasses ?? []
  };
}

export async function fetchHibpOrNews(): Promise<ThreatItem[]> {
  const key = process.env.HIBP_API_KEY;
  const domains = process.env.HIBP_DOMAINS?.split(',').map((x) => x.trim()).filter(Boolean) ?? [];

  if (!key) {
    console.info('[breachwatch] HIBP_API_KEY missing; using news fallback');
    return mockNews();
  }

  if (!domains.length) {
    console.info('[breachwatch] HIBP_API_KEY present but HIBP_DOMAINS missing; using local HIBP mock');
    return (hibpMock as HibpBreachItem[]).map(toThreat);
  }

  try {
    const all: ThreatItem[] = [];
    for (const domain of domains) {
      const url = `https://haveibeenpwned.com/api/v3/breacheddomain/${encodeURIComponent(domain)}`;
      const response = await fetchWithBackoff(url, {
        headers: {
          'hibp-api-key': key,
          'user-agent': 'breachwatch-dev'
        },
        next: { revalidate: 300 }
      });
      const payload = (await response.json()) as HibpBreachItem[];
      all.push(...payload.map(toThreat));
    }
    return all;
  } catch (error) {
    console.error('[breachwatch] HIBP domain fetch failed; falling back to news', error);
    return mockNews();
  }
}


