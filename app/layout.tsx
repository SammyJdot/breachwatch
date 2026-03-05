import type { Metadata } from 'next';
import 'leaflet/dist/leaflet.css';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'BreachWatch',
  description: 'Ultra-cyber breach and vulnerability dashboard'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}


