import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import type { ComplaintStatus } from '../../types';
import { isInsideKyrgyzstan } from '../../utils/kyrgyzstan';

const STATUS_COLORS: Record<ComplaintStatus, string> = {
  created:    '#4A90E2',
  assigned:   '#6366f1',
  processing: '#F5A623',
  resolved:   '#7ED321',
  rejected:   '#ef4444',
};

const BISHKEK: [number, number] = [74.5698, 42.8746];
const MAP_STATE_KEY = 'cpm_map_state';
const COORDS_KEY = 'cpm_complaint_coords';
const SOURCE_ID = 'complaints';
const LAYER_GLOW_ID = 'complaints-glow';      // outer glow for own markers
const LAYER_ID = 'complaints-circles';
const LAYER_SELECTED_ID = 'complaints-circles-selected';

export function loadCoords(): Record<string, [number, number]> {
  try { return JSON.parse(localStorage.getItem(COORDS_KEY) ?? '{}'); }
  catch { return {}; }
}

export function saveCoord(id: string, lngLat: [number, number]) {
  const all = loadCoords();
  all[id] = lngLat;
  localStorage.setItem(COORDS_KEY, JSON.stringify(all));
}

function loadMapState(): { center: [number, number]; zoom: number } | null {
  try {
    const raw = localStorage.getItem(MAP_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const [lng, lat] = parsed?.center ?? [];
    const zoom = parsed?.zoom;
    if (
      typeof lng !== 'number' || !isFinite(lng) ||
      typeof lat !== 'number' || !isFinite(lat) ||
      typeof zoom !== 'number' || !isFinite(zoom) ||
      zoom < 1 || zoom > 22
    ) return null;
    return { center: [lng, lat], zoom };
  } catch {
    return null;
  }
}

interface MarkerItem {
  id: string;
  status: ComplaintStatus;
  isPending?: boolean;
  isOwn?: boolean;   // own complaint = brighter, larger; others = muted, smaller
  apiLng?: number;
  apiLat?: number;
}

interface Props {
  markers: MarkerItem[];
  selectedId?: string | null;
  onSelectMarker?: (id: string) => void;
  onDeselect?: () => void;
  placing?: boolean;
  onPlace?: (lng: number, lat: number) => void;
  placedCoords?: [number, number] | null;
  flyToCoords?: [number, number] | null;
  onFlyDone?: () => void;
  bottomSheetOpen?: boolean;
  onOutsideKyrgyzstan?: () => void;
}

export function MapView({
  markers,
  selectedId,
  onSelectMarker,
  onDeselect,
  placing,
  onPlace,
  placedCoords,
  flyToCoords,
  onFlyDone,
  bottomSheetOpen,
  onOutsideKyrgyzstan,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const placedMarkerRef = useRef<maplibregl.Marker | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const [userPos, setUserPos] = useState<[number, number] | null>(null);

  // Stable refs for callbacks — avoids stale closures in map event handlers
  const onSelectMarkerRef = useRef(onSelectMarker);
  const onDeselectRef = useRef(onDeselect);
  const onPlaceRef = useRef(onPlace);
  const onOutsideKyrgyzstanRef = useRef(onOutsideKyrgyzstan);
  const placingRef = useRef(placing);
  // Flag: layer click fired before map click — suppress deselect
  const clickedFeatureRef = useRef(false);

  useLayoutEffect(() => { onSelectMarkerRef.current = onSelectMarker; }, [onSelectMarker]);
  useLayoutEffect(() => { onDeselectRef.current = onDeselect; }, [onDeselect]);
  useLayoutEffect(() => { onPlaceRef.current = onPlace; }, [onPlace]);
  useLayoutEffect(() => { onOutsideKyrgyzstanRef.current = onOutsideKyrgyzstan; }, [onOutsideKyrgyzstan]);
  useLayoutEffect(() => { placingRef.current = placing; }, [placing]);

  const savedState = loadMapState();
  const initialCenter: [number, number] = savedState?.center ?? BISHKEK;
  const initialZoom: number = savedState?.zoom ?? 13;

  // ── Init map once ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: initialCenter,
      zoom: initialZoom,
      minZoom: 6,
      maxZoom: 19,
      maxBounds: [[68.0, 38.5], [81.0, 44.0]],
      attributionControl: false,
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    map.on('load', () => {
      map.setPadding({ top: 60, bottom: 140, left: 0, right: 0 });

      // GeoJSON source — updated by the markers effect below
      map.addSource(SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      // Glow ring behind own markers — soft colored halo, filtered to not-selected own only
      map.addLayer({
        id: LAYER_GLOW_ID,
        type: 'circle',
        source: SOURCE_ID,
        filter: ['all',
          ['==', ['get', 'is_own'], true],
          ['!=', ['get', 'selected'], true],
          ['!=', ['get', 'pending'], true],
        ],
        paint: {
          'circle-radius': 14,
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.18,
          'circle-stroke-width': 0,
          'circle-blur': 0.6,
        },
      });

      // Regular markers (not selected)
      // Own: radius 9, full opacity, 2.5px white stroke
      // Others: radius 5, 40% opacity, no stroke — clearly secondary
      map.addLayer({
        id: LAYER_ID,
        type: 'circle',
        source: SOURCE_ID,
        filter: ['!=', ['get', 'selected'], true],
        paint: {
          'circle-radius': [
            'case',
            ['==', ['get', 'pending'], true], 7,   // pending: medium
            ['==', ['get', 'is_own'],  true], 9,   // own: large
            5,                                      // others: small
          ],
          'circle-color': [
            'case',
            ['==', ['get', 'is_own'], true], ['get', 'color'],  // own: status color
            '#6b7280',                                           // others: neutral gray
          ],
          'circle-stroke-width': [
            'case',
            ['==', ['get', 'is_own'], true], 2.5,
            0,
          ],
          'circle-stroke-color': 'rgba(255,255,255,0.9)',
          'circle-opacity': [
            'case',
            ['==', ['get', 'pending'], true], 0.6,
            ['==', ['get', 'is_own'],  true], 1,
            0.45,
          ],
        },
      });

      // Selected marker — own: radius 13 with color, others: radius 9 gray
      map.addLayer({
        id: LAYER_SELECTED_ID,
        type: 'circle',
        source: SOURCE_ID,
        filter: ['==', ['get', 'selected'], true],
        paint: {
          'circle-radius': [
            'case',
            ['==', ['get', 'is_own'], true], 13,
            9,
          ],
          'circle-color': [
            'case',
            ['==', ['get', 'is_own'], true], ['get', 'color'],
            '#9ca3af',
          ],
          'circle-stroke-width': 3,
          'circle-stroke-color': 'rgba(255,255,255,0.95)',
          'circle-opacity': 1,
        },
      });

      // Glow layer click (own markers) — same as main circle
      map.on('click', LAYER_GLOW_ID, (e) => {
        if (placingRef.current) return;
        const id = e.features?.[0]?.properties?.id as string | undefined;
        if (id) {
          clickedFeatureRef.current = true;
          onSelectMarkerRef.current?.(id);
        }
      });
      map.on('mouseenter', LAYER_GLOW_ID, () => {
        if (!placingRef.current) map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', LAYER_GLOW_ID, () => {
        map.getCanvas().style.cursor = placingRef.current ? 'crosshair' : '';
      });

      // Complaint marker click — use ref so closure is always current
      map.on('click', LAYER_ID, (e) => {
        if (placingRef.current) return;
        const id = e.features?.[0]?.properties?.id as string | undefined;
        if (id) {
          clickedFeatureRef.current = true;
          onSelectMarkerRef.current?.(id);
        }
      });
      map.on('click', LAYER_SELECTED_ID, (e) => {
        if (placingRef.current) return;
        const id = e.features?.[0]?.properties?.id as string | undefined;
        if (id) {
          clickedFeatureRef.current = true;
          onSelectMarkerRef.current?.(id);
        }
      });

      map.on('mouseenter', LAYER_ID, () => {
        if (!placingRef.current) map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', LAYER_ID, () => {
        map.getCanvas().style.cursor = placingRef.current ? 'crosshair' : '';
      });
      map.on('mouseenter', LAYER_SELECTED_ID, () => {
        if (!placingRef.current) map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', LAYER_SELECTED_ID, () => {
        map.getCanvas().style.cursor = placingRef.current ? 'crosshair' : '';
      });

      // General map click — placing or deselect
      map.on('click', (e) => {
        // If a feature click just fired, suppress deselect this tick
        if (clickedFeatureRef.current) {
          clickedFeatureRef.current = false;
          return;
        }
        if (placingRef.current && onPlaceRef.current) {
          if (!isInsideKyrgyzstan(e.lngLat.lng, e.lngLat.lat)) {
            onOutsideKyrgyzstanRef.current?.();
            return;
          }
          onPlaceRef.current(e.lngLat.lng, e.lngLat.lat);
        } else {
          onDeselectRef.current?.();
        }
      });
    });

    map.on('moveend', () => {
      const c = map.getCenter();
      localStorage.setItem(MAP_STATE_KEY, JSON.stringify({
        center: [c.lng, c.lat],
        zoom: map.getZoom(),
      }));
    });

    mapRef.current = map;

    // Always request geolocation — show dot if already granted, don't fly if map state exists
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lngLat: [number, number] = [pos.coords.longitude, pos.coords.latitude];
          setUserPos(lngLat);
          if (!savedState) {
            map.flyTo({ center: lngLat, zoom: 14, duration: 1500 });
          }
        },
        () => { /* permission denied — user can tap My Location */ },
        { enableHighAccuracy: true, timeout: 8000 },
      );
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Cursor update when placing mode changes ────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = placing ? 'crosshair' : '';
  }, [placing]);

  // ── flyToCoords (My Location button) ──────────────────────────────────────
  useEffect(() => {
    if (!flyToCoords || !mapRef.current) return;
    const map = mapRef.current;
    setUserPos(flyToCoords);
    map.flyTo({ center: flyToCoords, zoom: 15, duration: 1500 });
    map.once('moveend', () => onFlyDone?.());
  }, [flyToCoords, onFlyDone]);

  // ── Bottom sheet padding ───────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      padding: { top: 60, bottom: bottomSheetOpen ? 280 : 140, left: 0, right: 0 },
      duration: 300,
    });
  }, [bottomSheetOpen]);

  // ── User location DOM marker ───────────────────────────────────────────────
  // Single stable point — DOM marker is fine, not re-created during map pan
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userPos) return;

    userMarkerRef.current?.remove();
    const el = document.createElement('div');
    el.style.cssText = `
      width:18px;height:18px;border-radius:50%;
      background:#4A90E2;border:3px solid white;
      box-shadow:0 0 0 5px rgba(74,144,226,0.25);
      pointer-events:none;
    `;
    userMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat(userPos)
      .addTo(map);
    return () => { userMarkerRef.current?.remove(); };
  }, [userPos]);

  // ── Complaint markers via GeoJSON source (WebGL — no drift) ───────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const buildAndSet = () => {
      const source = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
      if (!source) return;

      const features: GeoJSON.Feature<GeoJSON.Point>[] = [];
      for (const m of markers) {
        let coords: [number, number] | null = null;
        if (m.isPending) {
          const stored = loadCoords()[m.id];
          if (stored) coords = stored;
        } else {
          if (m.apiLng != null && m.apiLat != null) coords = [m.apiLng, m.apiLat];
        }
        if (!coords) continue;

        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: coords },
          properties: {
            id: m.id,
            color: m.isPending ? '#888888' : STATUS_COLORS[m.status],
            selected: m.id === selectedId,
            pending: !!m.isPending,
            is_own: m.isPending ? true : !!m.isOwn,
          },
        });
      }

      source.setData({ type: 'FeatureCollection', features });
    };

    if (map.isStyleLoaded()) {
      buildAndSet();
    } else {
      map.once('load', buildAndSet);
    }
  }, [markers, selectedId]);

  // ── Placed (pending) marker — DOM marker with CSS pulse animation ──────────
  useEffect(() => {
    const map = mapRef.current;
    placedMarkerRef.current?.remove();
    placedMarkerRef.current = null;
    if (!map || !placedCoords) return;

    const el = document.createElement('div');
    el.style.cssText = `
      width:18px;height:18px;border-radius:50%;
      background:#4A90E2;border:3px solid white;
      box-shadow:0 0 12px rgba(74,144,226,0.8);
      animation:pulse-ring 1.2s ease-out infinite;
      pointer-events:none;
    `;
    placedMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat(placedCoords)
      .addTo(map);
  }, [placedCoords]);

  return <div ref={containerRef} className="absolute inset-0 z-0" />;
}
