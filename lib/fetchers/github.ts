import type { GithubAdvisoryItem, ThreatItem } from '@/lib/types';
import { fetchWithBackoff } from '@/lib/server/http';

const GITHUB_ADVISORY_API = 'https://api.github.com/advisories';

function productLabel(item: GithubAdvisoryItem): string[] {
  const packages = item.vulnerabilities
    ?.map((vuln) => {
      const ecosystem = vuln.package?.ecosystem;
      const name = vuln.package?.name;
      return [ecosystem, name].filter(Boolean).join(' ');
    })
    .filter(Boolean) ?? [];

  return Array.from(new Set(packages)).slice(0, 5);
}

export async function fetchGithubAdvisories(): Promise<ThreatItem[]> {
  const url = new URL(GITHUB_ADVISORY_API);
  url.searchParams.set('per_page', '60');
  url.searchParams.set('sort', 'published');
  url.searchParams.set('direction', 'desc');

  const response = await fetchWithBackoff(url.toString(), {
    headers: {
      'X-GitHub-Api-Version': '2022-11-28',
      'user-agent': 'breachwatch-live-dashboard'
    },
    next: { revalidate: 300 }
  });
  const payload = (await response.json()) as GithubAdvisoryItem[];

  return payload.map((item) => ({
    id: item.cve_id ?? item.ghsa_id,
    source: 'github',
    title: item.summary,
    description: item.description || item.summary,
    cvss: item.cvss?.score ?? null,
    publishedAt: item.published_at ?? item.updated_at,
    isKev: false,
    affectedProducts: productLabel(item),
    sourceName: 'GitHub Security Advisories',
    sourceUrl: item.html_url || item.url,
    severity: item.severity ?? 'unknown',
    geo: { countryCode: 'GLOBAL', lat: 20, lon: 0 }
  }));
}