import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';

interface Props {
  lat: number;
  lng: number;
}

export function ComplaintMiniMap({ lat, lng }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [lng, lat],
      zoom: 14,
      interactive: false,
      attributionControl: false,
    });

    const el = document.createElement('div');
    el.style.cssText = `
      width:16px;height:16px;border-radius:50%;
      background:#4A90E2;border:2.5px solid rgba(255,255,255,0.9);
      box-shadow:0 0 10px rgba(74,144,226,0.6);
    `;
    new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(map);

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  // Run only once — lat/lng are stable for a given complaint
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-44 rounded-[20px] overflow-hidden"
    />
  );
}
