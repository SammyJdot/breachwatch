import type { HibpBreachItem, ThreatItem } from '@/lib/types';
import { fetchWithBackoff } from '@/lib/server/http';

function toThreat(item: HibpBreachItem): ThreatItem {
  return {
    id: `HIBP-${item.Name}`,
    source: 'hibp',
    title: item.Title,
    description: item.Description.replace(/<[^>]*>/g, ''),
    cvss: null,
    publishedAt: new Date(item.BreachDate).toISOString(),
    isKev: false,
    affectedProducts: item.DataClasses ?? [],
    sourceName: 'Have I Been Pwned',
    sourceUrl: item.Domain ? `https://haveibeenpwned.com/PwnedWebsites#${item.Name}` : 'https://haveibeenpwned.com/PwnedWebsites',
    severity: 'medium',
    geo: { countryCode: 'GLOBAL', lat: 20, lon: 0 }
  };
}

export async function fetchHibpBreaches(): Promise<ThreatItem[]> {
  const key = process.env.HIBP_API_KEY;
  const domains = process.env.HIBP_DOMAINS?.split(',').map((x) => x.trim()).filter(Boolean) ?? [];

  if (!key || !domains.length) return [];

  const all: ThreatItem[] = [];
  for (const domain of domains) {
    const url = `https://haveibeenpwned.com/api/v3/breacheddomain/${encodeURIComponent(domain)}`;
    const response = await fetchWithBackoff(url, {
      headers: {
        'hibp-api-key': key,
        'user-agent': 'breachwatch-live-dashboard'
      },
      next: { revalidate: 300 }
    });
    const payload = (await response.json()) as HibpBreachItem[];
    all.push(...payload.map(toThreat));
  }
  return all;
}