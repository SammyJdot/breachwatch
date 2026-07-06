import type { ThreatItem } from '@/lib/types';
import { fetchWithBackoff } from '@/lib/server/http';

interface AdvisoryFeed {
  name: string;
  url: string;
  countryCode: string;
  lat: number;
  lon: number;
}

const FEEDS: AdvisoryFeed[] = [
  {
    name: 'CISA Cybersecurity Advisories',
    url: 'https://www.cisa.gov/news-events/cybersecurity-advisories.xml',
    countryCode: 'US',
    lat: 38.9072,
    lon: -77.0369
  },
  {
    name: 'NCSC UK Advisories',
    url: 'https://www.ncsc.gov.uk/api/1/services/v1/report-rss-feed.xml',
    countryCode: 'GB',
    lat: 51.5072,
    lon: -0.1276
  },
  {
    name: 'CERT-EU Security Advisories',
    url: 'https://cert.europa.eu/publications/security-advisories-rss',
    countryCode: 'EU',
    lat: 50.8503,
    lon: 4.3517
  },
  {
    name: 'Australian Cyber Security Centre Alerts',
    url: 'https://www.cyber.gov.au/acsc/view-all-content/alerts/rss.xml',
    countryCode: 'AU',
    lat: -35.2809,
    lon: 149.13
  },
  {
    name: 'Canadian Centre for Cyber Security Alerts',
    url: 'https://www.cyber.gc.ca/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en',
    countryCode: 'CA',
    lat: 45.4215,
    lon: -75.6972
  },
  {
    name: 'JPCERT/CC Advisories',
    url: 'https://www.jpcert.or.jp/english/rss/jpcert.rdf',
    countryCode: 'JP',
    lat: 35.6764,
    lon: 139.65
  }
];

function decodeEntities(value: string): string {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");
}

function stripHtml(value: string): string {
  return decodeEntities(value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? stripHtml(match[1]) : '';
}

function getLink(block: string): string {
  const link = getTag(block, 'link');
  if (link) return link;
  const href = block.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i)?.[1];
  return href ? decodeEntities(href) : '';
}

function normalizeDate(value: string): string {
  const parsed = value ? new Date(value) : new Date();
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function inferSeverity(text: string): ThreatItem['severity'] {
  const lower = text.toLowerCase();
  if (lower.includes('critical') || lower.includes('actively exploited') || lower.includes('emergency')) return 'critical';
  if (lower.includes('high') || lower.includes('ransomware') || lower.includes('exploitation')) return 'high';
  if (lower.includes('medium') || lower.includes('moderate')) return 'medium';
  if (lower.includes('low')) return 'low';
  return 'unknown';
}

function parseFeed(xml: string, feed: AdvisoryFeed): ThreatItem[] {
  const itemBlocks = Array.from(xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)).map((match) => match[0]);

  return itemBlocks.slice(0, 15).map((block, index) => {
    const title = getTag(block, 'title') || 'Untitled advisory';
    const description = getTag(block, 'description') || getTag(block, 'summary') || title;
    const published = getTag(block, 'pubDate') || getTag(block, 'published') || getTag(block, 'updated');
    const link = getLink(block) || feed.url;
    const rawId = getTag(block, 'guid') || getTag(block, 'id');
    const id = rawId && rawId !== title ? rawId : link || `${feed.name}-${index}-${title}`;
    const severity = inferSeverity(`${title} ${description}`);

    return {
      id: `ADV-${feed.countryCode}-${Buffer.from(id).toString('base64url').slice(0, 16)}`,
      source: 'advisory',
      title,
      description,
      cvss: severity === 'critical' ? 9 : severity === 'high' ? 7.5 : null,
      publishedAt: normalizeDate(published),
      isKev: false,
      affectedProducts: [],
      sourceName: feed.name,
      sourceUrl: link,
      severity,
      geo: { countryCode: feed.countryCode, lat: feed.lat, lon: feed.lon }
    } satisfies ThreatItem;
  });
}

export async function fetchGlobalAdvisories(): Promise<ThreatItem[]> {
  const settled = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const response = await fetchWithBackoff(feed.url, {
        headers: { Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8' },
        next: { revalidate: 300 }
      });
      return parseFeed(await response.text(), feed);
    })
  );

  return settled.flatMap((result, index) => {
    if (result.status === 'fulfilled') return result.value;
    console.error(`[breachwatch] advisory feed failed: ${FEEDS[index].name}`, result.reason);
    return [];
  });
}
