export type ThreatSource = 'nvd' | 'cisa' | 'hibp' | 'news';

export interface ThreatGeo {
  countryCode?: string;
  lat?: number;
  lon?: number;
}

export interface ThreatItem {
  id: string;
  source: ThreatSource;
  title: string;
  description: string;
  cvss: number | null;
  publishedAt: string;
  isKev: boolean;
  affectedProducts: string[];
  sector?: ThreatSector;
  geo?: ThreatGeo;
}

export type ThreatSector = 'finance' | 'healthcare' | 'retail' | 'gov' | 'tech' | 'other';

export interface NvdCveItem {
  id: string;
  published?: string;
  descriptions?: Array<{ lang: string; value: string }>;
  metrics?: {
    cvssMetricV31?: Array<{ cvssData?: { baseScore?: number } }>;
    cvssMetricV30?: Array<{ cvssData?: { baseScore?: number } }>;
    cvssMetricV2?: Array<{ cvssData?: { baseScore?: number } }>;
  };
  configurations?: Array<{
    nodes?: Array<{
      cpeMatch?: Array<{ criteria?: string }>;
    }>;
  }>;
}

export interface NvdCveResponse {
  vulnerabilities?: Array<{
    cve: NvdCveItem;
  }>;
}

export interface CisaKevResponse {
  vulnerabilities: Array<{
    cveID: string;
    vendorProject: string;
    product: string;
    vulnerabilityName: string;
    shortDescription: string;
    dateAdded: string;
  }>;
}

export interface HibpBreachItem {
  Name: string;
  Title: string;
  Domain?: string;
  BreachDate: string;
  Description: string;
  DataClasses?: string[];
}

export interface TimelinePoint {
  label: string;
  count: number;
}


