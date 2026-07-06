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
  return Array.from(set).slice(0, 5);
}

function severityFromCvss(score: number | null): ThreatItem['severity'] {
  if (score === null) return 'unknown';
  if (score >= 9) return 'critical';
  if (score >= 7) return 'high';
  if (score >= 4) return 'medium';
  return 'low';
}

function nvdDate(date: Date): string {
  return date.toISOString().replace('Z', '').slice(0, 23);
}

function toThreats(payload: NvdCveResponse): ThreatItem[] {
  return (payload.vulnerabilities ?? []).map((entry) => {
    const cve = entry.cve;
    const cvss = extractCvss(cve);
    return {
      id: cve.id,
      source: 'nvd',
      title: cve.id,
      description: pickDescription(cve.descriptions),
      cvss,
      publishedAt: cve.published ?? new Date().toISOString(),
      isKev: false,
      affectedProducts: extractProducts(cve),
      sourceName: 'NVD CVE 2.0',
      sourceUrl: `https://nvd.nist.gov/vuln/detail/${cve.id}`,
      severity: severityFromCvss(cvss),
      geo: { countryCode: 'GLOBAL', lat: 20, lon: 0 }
    } satisfies ThreatItem;
  });
}

export async function fetchNvdCves(minCvss?: number): Promise<ThreatItem[]> {
  const apiKey = process.env.NVD_API_KEY;
  const url = new URL('https://services.nvd.nist.gov/rest/json/cves/2.0');
  const end = new Date();
  const start = new Date(end.getTime() - 14 * 24 * 60 * 60 * 1000);

  url.searchParams.set('resultsPerPage', '120');
  url.searchParams.set('startIndex', '0');
  url.searchParams.set('pubStartDate', nvdDate(start));
  url.searchParams.set('pubEndDate', nvdDate(end));

  const response = await fetchWithBackoff(url.toString(), {
    headers: apiKey ? { apiKey } : undefined,
    next: { revalidate: 300 }
  });
  const data = (await response.json()) as NvdCveResponse;
  const normalized = toThreats(data);
  return typeof minCvss === 'number'
    ? normalized.filter((item) => (item.cvss ?? 0) >= minCvss)
    : normalized;
}