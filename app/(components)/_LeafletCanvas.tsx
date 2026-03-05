'use client';

import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import type { ThreatItem } from '@/lib/types';
import styles from './MapPanel.module.css';

interface LeafletCanvasProps {
  items: ThreatItem[];
}

export function LeafletCanvas({ items }: LeafletCanvasProps) {
  const mapItems = items.filter((item) => item.geo?.lat && item.geo?.lon).slice(0, 80);

  return (
    <div className={styles.mapWrap}>
      <MapContainer
        center={[20, 0]}
        zoom={2}
        scrollWheelZoom
        style={{ height: 320, width: '100%' }}
        attributionControl={false}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors &copy; CARTO'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        {mapItems.map((item) => {
          const high = (item.cvss ?? 0) >= 9;
          return (
            <CircleMarker
              key={`${item.id}-${item.publishedAt}`}
              center={[item.geo!.lat!, item.geo!.lon!]}
              radius={high ? 10 : 6}
              pathOptions={{
                color: high ? '#ff4d6d' : '#00f6ff',
                fillColor: high ? '#ff4d6d' : '#00f6ff',
                fillOpacity: 0.35,
                className: high ? 'highSeverityNode' : undefined
              }}
            >
              <Popup>
                <strong>{item.id}</strong>
                <br />
                {item.title}
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
      <div className={styles.legend}>
        High severity nodes pulse red. Tiles: OpenStreetMap + CARTO.
      </div>
    </div>
  );
}