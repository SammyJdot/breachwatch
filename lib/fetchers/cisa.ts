import cisaMock from '@/data/mock/cisa-kev.json';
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
    affectedProducts: [`${entry.vendorProject} ${entry.product}`]
  }));
}

export async function fetchCisaKev(): Promise<ThreatItem[]> {
  const url = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
  try {
    const response = await fetchWithBackoff(url, { next: { revalidate: 300 } });
    const data = (await response.json()) as CisaKevResponse;
    return toKevThreats(data);
  } catch (error) {
    console.error('[breachwatch] CISA KEV fetch failed; using mock data', error);
    return toKevThreats(cisaMock as CisaKevResponse);
  }
}


