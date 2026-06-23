// Simplified Kyrgyzstan polygon [lng, lat] vertices (clockwise)
// Source: approximate country boundary
const KG_POLYGON: [number, number][] = [
  [69.28, 42.84], [70.00, 43.24], [71.00, 43.20], [72.00, 43.10],
  [73.00, 42.90], [74.20, 43.00], [75.00, 43.10], [76.00, 42.95],
  [77.00, 42.95], [78.00, 43.10], [79.00, 43.22], [80.26, 42.70],
  [80.00, 41.50], [79.50, 40.50], [78.50, 40.00], [77.00, 39.50],
  [75.00, 39.20], [73.50, 39.30], [71.50, 39.80], [70.00, 40.50],
  [69.30, 41.50], [69.28, 42.84],
];

// Ray-casting point-in-polygon
export function isInsideKyrgyzstan(lng: number, lat: number): boolean {
  // Small tolerance for border GPS imprecision (~500m)
  const TOLERANCE = 0.005;
  return pointInPolygon(lng, lat, KG_POLYGON) ||
         isNearBorder(lng, lat, KG_POLYGON, TOLERANCE);
}

function pointInPolygon(lng: number, lat: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > lat) !== (yj > lat)) &&
      (lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function isNearBorder(lng: number, lat: number, poly: [number, number][], tol: number): boolean {
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const d = distToSegment(lng, lat, poly[j], poly[i]);
    if (d < tol) return true;
  }
  return false;
}

function distToSegment(px: number, py: number, a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  if (dx === 0 && dy === 0) return Math.hypot(px - a[0], py - a[1]);
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
}

export const KG_BOUNDS: [[number, number], [number, number]] = [
  [69.0, 39.0],   // SW [lng, lat]
  [80.5, 43.5],   // NE [lng, lat]
];
