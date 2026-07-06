import type { CisaKevResponse, ThreatItem } from '@/lib/types';
import { fetchWithBackoff } from '@/lib/server/http';

function toKevThreats(payload: CisaKevResponse): ThreatItem[] {
  return payload.vulnerabilities.map((entry) => ({
    id: entry.cveID,
    source: 'cisa',
    title: `${entry.cveID} - ${entry.vulnerabilityName}`,
    description: entry.shortDescription,
    cvss: null,
    publishedAt: new Date(entry.dateAdded).toISOString(),
    isKev: true,
    affectedProducts: [`${entry.vendorProject} ${entry.product}`],
    sourceName: 'CISA Known Exploited Vulnerabilities',
    sourceUrl: `https://www.cisa.gov/known-exploited-vulnerabilities-catalog?search_api_fulltext=${encodeURIComponent(entry.cveID)}`,
    severity: 'critical',
    geo: { countryCode: 'US', lat: 38.9072, lon: -77.0369 }
  }));
}

export async function fetchCisaKev(): Promise<ThreatItem[]> {
  const url = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
  const response = await fetchWithBackoff(url, { next: { revalidate: 300 } });
  const data = (await response.json()) as CisaKevResponse;
  return toKevThreats(data);
}