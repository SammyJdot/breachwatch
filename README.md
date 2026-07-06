# BreachWatch

Ultra-cyber Next.js (App Router) + TypeScript dashboard for live global threat telemetry (NVD + CISA KEV + GitHub Security Advisories + regional advisory RSS + optional HIBP), with a hidden cyber Sudoku Easter egg.

## Stack

- Next.js App Router + TypeScript
- Custom CSS (global + CSS Modules, no Tailwind)
- Recharts (risk/timeline charts)
- Leaflet + react-leaflet (geo map)
- Server API route with in-memory TTL caching and per-source live health
- Jest tests for Sudoku engine

## Environment Variables

Create `.env.local` in project root:

```env
HIBP_API_KEY=
HIBP_DOMAINS=example.com,acme.com
NVD_API_KEY=
NEXT_PUBLIC_MAPTILER_KEY=
```

Notes:
- `HIBP_API_KEY` is optional. If missing, the HIBP source is skipped rather than mocked.
- `HIBP_DOMAINS` is optional; used only when `HIBP_API_KEY` is present.
- `NVD_API_KEY` is optional, but recommended for higher NVD rate limits.
- BreachWatch now returns live sources only. If a source is unavailable, `/api/v1/threats` includes a failed source status and continues with other successful live feeds.
- `NEXT_PUBLIC_MAPTILER_KEY` is optional and currently unused because OpenStreetMap tiles are the default.

## Run Local

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## API

- `GET /api/v1/threats`
- Query params:
  - `critical=1` or `critical=true` filters CVE stream to CVSS >= 7
  - `limit=120` max number of returned normalized items

Normalized item shape:

```ts
{
  id: string;
  source: 'nvd' | 'cisa' | 'hibp' | 'github' | 'advisory';
  title: string;
  description: string;
  cvss: number | null;
  publishedAt: string;
  isKev: boolean;
  affectedProducts: string[];
  geo?: { countryCode?: string; lat?: number; lon?: number };
  sourceName?: string;
  sourceUrl?: string;
  severity?: 'critical' | 'high' | 'medium' | 'low' | 'unknown';
}
```

## Sudoku Easter Egg Triggers

Any one of these opens the hidden full-screen cyber Sudoku modal:

1. Konami code anywhere in app:
   `Up Up Down Down Left Right Left Right B A`
2. Click the Risk Gauge 5 times within 3 seconds.
3. Type `sudo access` in top terminal input and press Enter.

## Sudoku Details

- 9x9 board
- Difficulties:
  - `easy` (40 clues)
  - `medium` (32 clues)
  - `hard` (26 clues)
- Deterministic seed option for reproducible puzzles
- Backtracking generator + solver + validator + mask function
- Up to 3 hints per puzzle

Run Sudoku tests:

```bash
npm test
```

## Project Structure

- `app/layout.tsx`
- `app/page.tsx`
- `app/(components)/*`
- `app/api/v1/threats/route.ts`
- `lib/fetchers/*`
- `lib/sudoku.ts`
- `lib/types.ts`
- `components/ui/*`
- `styles/globals.css`
- `data/mock/*`
- `__tests__/sudoku.test.ts`

