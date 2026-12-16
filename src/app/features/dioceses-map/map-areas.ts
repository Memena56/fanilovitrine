import { Diocese } from './dioceses-map.component';

/** Point-in-polygon on one ring of [x, y] points (even-odd rule). */
export function inRing(x: number, y: number, ring: number[][]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j];
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) c = !c;
  }
  return c;
}

export interface Area { name: string; diocese: string; polys: number[][][][]; }

/**
 * Area that contains point (x, y). Coastal towns can fall just outside the simplified
 * coastline, so if no area contains it, the nearest one within `tolerance` is used.
 */
export function areaOf(x: number, y: number, areas: Area[], tolerance: number): Area | null {
  for (const a of areas) {
    for (const poly of a.polys) {
      if (inRing(x, y, poly[0]) && !poly.slice(1).some(h => inRing(x, y, h))) return a;
    }
  }
  let best: Area | null = null, bestD = tolerance * tolerance;
  for (const a of areas) {
    for (const poly of a.polys) for (const [px, py] of poly[0]) {
      const d = (px - x) ** 2 + (py - y) ** 2;
      if (d < bestD) { bestD = d; best = a; }
    }
  }
  return best;
}

/**
 * Names of the areas (districts) shown in purple: those holding a faritra pin of their own diocese.
 * `project` turns a [lat, lng] pin into the same coordinates as the areas.
 */
export function faniloAreas(dioceses: Diocese[], areas: Area[], project: (lat: number, lng: number) => [number, number], tolerance: number): Set<string> {
  const out = new Set<string>();
  for (const d of dioceses) {
    for (const f of d.faritra) {
      if (!f.pin) continue;
      const [x, y] = project(f.pin[0], f.pin[1]);
      const a = areaOf(x, y, areas, tolerance);
      if (a && a.diocese === d.name) out.add(a.name);
    }
  }
  return out;
}

export function totals(dioceses: Diocese[]) {
  return {
    dioceses: dioceses.length,
    faritra: dioceses.reduce((n, d) => n + d.faritra.length, 0),
    fivondronana: dioceses.reduce((n, d) => n + d.otherFivondronana.length + d.faritra.reduce((m, f) => m + f.fivondronana.length, 0), 0),
  };
}
