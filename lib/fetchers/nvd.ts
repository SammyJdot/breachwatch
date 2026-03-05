import nvdMock from '@/data/mock/nvd.json';
import type { NvdCveItem, NvdCveResponse, ThreatItem } from '@/lib/types';
import { fetchWithBackoff } from '@/lib/server/http';

function pickDescription(descriptions?: Array<{ lang: string; value: string }>): string {
  return descriptions?.find((d) => d.lang === 'en')?.value ?? 'No description provided.';
}

function extractCvss(cve: NvdCveItem): number | null {
  const v31 = cve.metrics?.cvssMetricV31?.[0]?.cvssData?.baseScore;
  const v30 = cve.metrics?.cvssMetricV30?.[0]?.cvssData?.baseScore;
  const v2 = cve.metrics?.cvssMetricV2?.[0]?.cvssData?.baseScore;
  return v31 ?? v30 ?? v2 ?? null;
}

function extractProducts(cve: NvdCveItem): string[] {
  const set = new Set<string>();
  cve.configurations?.forEach((cfg) => {
    cfg.nodes?.forEach((node) => {
      node.cpeMatch?.forEach((match) => {
        if (!match.criteria) return;
        const parts = match.criteria.split(':');
        if (parts.length >= 5) {
          set.add(`${parts[3]} ${parts[4]}`.replaceAll('_', ' '));
        }
      });
    });
  });
  return Array.from(set).slice(0, 4);
}

function toThreats(payload: NvdCveResponse): ThreatItem[] {
  return (payload.vulnerabilities ?? []).map((entry) => {
    const cve = entry.cve;
    return {
      id: cve.id,
      source: 'nvd',
      title: cve.id,
      description: pickDescription(cve.descriptions),
      cvss: extractCvss(cve),
      publishedAt: cve.published ?? new Date().toISOString(),
      isKev: false,
      affectedProducts: extractProducts(cve)
    } satisfies ThreatItem;
  });
}

export async function fetchNvdCves(minCvss?: number): Promise<ThreatItem[]> {
  const apiKey = process.env.NVD_API_KEY;
  const url = new URL('https://services.nvd.nist.gov/rest/json/cves/2.0');
  url.searchParams.set('resultsPerPage', '60');
  url.searchParams.set('startIndex', '0');

  try {
    const response = await fetchWithBackoff(url.toString(), {
      headers: apiKey ? { apiKey } : undefined,
      next: { revalidate: 300 }
    });
    const data = (await response.json()) as NvdCveResponse;
    const normalized = toThreats(data);
    return typeof minCvss === 'number'
      ? normalized.filter((item) => (item.cvss ?? 0) >= minCvss)
      : normalized;
  } catch (error) {
    console.error('[breachwatch] NVD fetch failed; using mock data', error);
    const mock = toThreats(nvdMock as NvdCveResponse);
    return typeof minCvss === 'number' ? mock.filter((item) => (item.cvss ?? 0) >= minCvss) : mock;
  }
}


