import { Component, AfterViewInit, OnDestroy, ElementRef, ViewChild, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import * as L from 'leaflet';
import { DiocesesService } from './dioceses.service';
import { Area, faniloAreas } from './map-areas';

export interface Faritra {
  name: string;
  vikaria?: string;
  pin?: [number, number];
  fivondronana: string[];
}
export interface Diocese {
  name: string;
  seat: [number, number];
  faritra: Faritra[];
  otherFivondronana: string[];
}

const BLUE = '#93c5fd';      // dioceses
const BLUE_ON = '#60a5fa';   // selected diocese
const PURPLE = '#8b5cf6';    // districts with Fanilo
const BORDER = '#1e3a8a';    // diocese borders

/**
 * Interactive Madagascar map: dioceses in blue, districts with Fanilo in purple,
 * a pin for each faritra; the side list shows a diocese's faritra and a faritra's fivondronana.
 * Data: dioceses, faritra and fivondronana from the database (/api/dioceses, edited in admin);
 * a district is purple when it holds a faritra pin of its own diocese. District borders
 * from geoBoundaries (BNGRC / OCHA, CC BY 3.0 IGO).
 */
@Component({
  selector: 'app-dioceses-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dioceses-map.component.html',
  styleUrl: './dioceses-map.component.css'
})
export class DiocesesMapComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapEl') mapEl!: ElementRef<HTMLDivElement>;

  dioceses: Diocese[] = [];
  selectedDiocese: Diocese | null = null;
  selectedFaritra: Faritra | null = null;
  loading = true;
  failed = false;

  private map?: L.Map;
  private districtLayer?: L.GeoJSON;
  private pinLayer = L.layerGroup();
  private pins = new Map<Faritra, L.Marker>();
  private homeBounds?: L.LatLngBounds;

  constructor(private http: HttpClient, private zone: NgZone, private route: ActivatedRoute, private diocesesService: DiocesesService) {}

  get totalFaritra(): number { return this.dioceses.reduce((n, d) => n + d.faritra.length, 0); }
  get totalFivondronana(): number {
    return this.dioceses.reduce((n, d) => n + d.otherFivondronana.length
      + d.faritra.reduce((m, f) => m + f.fivondronana.length, 0), 0);
  }

  /** Faritra of the selected diocese, grouped by vikaria (Antananarivo) or in one group. */
  get faritraGroups(): { vikaria: string | null; items: Faritra[] }[] {
    const d = this.selectedDiocese;
    if (!d) return [];
    const groups = new Map<string | null, Faritra[]>();
    for (const f of d.faritra) {
      const k = f.vikaria ? 'Vikaria ' + f.vikaria : null;
      groups.set(k, [...(groups.get(k) ?? []), f]);
    }
    return [...groups].map(([vikaria, items]) => ({ vikaria, items }));
  }

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      this.map = L.map(this.mapEl.nativeElement, {
        zoomSnap: 0.25, zoomDelta: 0.5, minZoom: 5, maxZoom: 12,
        attributionControl: false, scrollWheelZoom: false, zoomControl: false,
      });
      L.control.zoom({ position: 'topright' }).addTo(this.map);
      this.map.setView([-19, 47], 5);
      this.pinLayer.addTo(this.map);
    });

    forkJoin({
      districts: this.http.get<GeoJSON.FeatureCollection>('/assets/map/districts.json'),
      borders: this.http.get<GeoJSON.Feature>('/assets/map/diocese-borders.json'),
      dioceses: this.diocesesService.getAllOrDefault(),
    }).subscribe({
      next: ({ districts, borders, dioceses }) => {
        this.dioceses = dioceses;
        this.markFanilo(districts);
        this.loading = false;
        this.zone.runOutsideAngular(() => this.draw(districts, borders));
        // Open a diocese directly, e.g. /mombamomba/diosezy?diosezy=Mahajanga (from the home page map)
        const wanted = this.route.snapshot.queryParamMap.get('diosezy');
        const d = wanted && this.dioceses.find(x => x.name === wanted);
        if (d) setTimeout(() => this.selectDiocese(d), 300);
      },
      error: () => { this.loading = false; this.failed = true; },
    });
  }

  ngOnDestroy(): void { this.map?.remove(); }

  /** Set properties.fanilo on each district from the faritra pins. */
  private markFanilo(districts: GeoJSON.FeatureCollection) {
    const areas: Area[] = districts.features.map(f => ({
      name: (f.properties as any).district,
      diocese: (f.properties as any).diocese,
      polys: (f.geometry as GeoJSON.MultiPolygon).coordinates as number[][][][],
    }));
    const purple = faniloAreas(this.dioceses, areas, (lat, lng) => [lng, lat], 0.05);
    for (const f of districts.features) (f.properties as any).fanilo = purple.has((f.properties as any).district);
  }

  private draw(districts: GeoJSON.FeatureCollection, borders: GeoJSON.Feature) {
    const map = this.map!;
    this.districtLayer = L.geoJSON(districts, {
      style: f => this.districtStyle(f),
      onEachFeature: (f, layer) => {
        const p = f.properties as { district: string; diocese: string; fanilo: boolean };
        layer.bindTooltip(`<strong>${p.district}</strong><br>Diosezy ${p.diocese}${p.fanilo ? '<br><span style="color:#6d28d9">Misy Fanilo</span>' : ''}`,
          { sticky: true, direction: 'top', className: 'fanilo-tip' });
        layer.on('click', () => this.zone.run(() => {
          const d = this.dioceses.find(x => x.name === p.diocese);
          if (d) this.selectDiocese(d);
        }));
      },
    }).addTo(map);
    L.geoJSON(borders, { style: { color: BORDER, weight: 1.6, opacity: 0.9 }, interactive: false }).addTo(map);

    for (const d of this.dioceses) {
      for (const f of d.faritra) {
        if (!f.pin) continue;
        const m = L.marker(f.pin, {
          icon: L.divIcon({ className: 'fanilo-pin', html: '<i class="ti ti-map-pin-filled"></i>', iconSize: [26, 26], iconAnchor: [13, 25] }),
          title: f.name, keyboard: true,
        });
        m.bindTooltip(f.name, { direction: 'top', offset: [0, -24], className: 'fanilo-pin-label' });
        m.on('click', () => this.zone.run(() => { this.selectDiocese(d, false); this.selectFaritra(f); }));
        this.pins.set(f, m);
        m.addTo(this.pinLayer);
      }
    }
    this.homeBounds = this.districtLayer.getBounds();
    map.fitBounds(this.homeBounds, { padding: [10, 10] });
  }

  private districtStyle(f?: GeoJSON.Feature): L.PathOptions {
    const p = (f?.properties ?? {}) as { diocese: string; fanilo: boolean };
    const on = this.selectedDiocese?.name === p.diocese;
    const dim = !!this.selectedDiocese && !on;
    return {
      color: '#ffffff', weight: 0.6, opacity: 0.9,
      fillColor: p.fanilo ? PURPLE : on ? BLUE_ON : BLUE,
      fillOpacity: dim ? 0.35 : p.fanilo ? 0.85 : 0.9,
    };
  }

  selectDiocese(d: Diocese, zoom = true) {
    this.selectedDiocese = d;
    this.selectedFaritra = null;
    this.zone.runOutsideAngular(() => {
      this.districtLayer?.setStyle(f => this.districtStyle(f));
      this.pins.forEach(m => m.closeTooltip());
      if (zoom && this.districtLayer && this.map) {
        const b = L.latLngBounds([]);
        this.districtLayer.eachLayer(l => {
          const feat = (l as L.GeoJSON & { feature: GeoJSON.Feature }).feature;
          if ((feat.properties as { diocese: string }).diocese === d.name) b.extend((l as L.Polygon).getBounds());
        });
        d.faritra.forEach(f => f.pin && b.extend(f.pin));
        if (b.isValid()) this.map.flyToBounds(b, { padding: [24, 24], duration: 0.6, maxZoom: 10 });
      }
    });
  }

  selectFaritra(f: Faritra) {
    this.selectedFaritra = f;
    const m = this.pins.get(f);
    if (m && this.map) {
      this.zone.runOutsideAngular(() => {
        this.pins.forEach(x => x.closeTooltip());
        const z = Math.max(this.map!.getZoom(), 9);
        this.map!.flyTo(m.getLatLng(), z, { duration: 0.6 });
        this.map!.once('moveend', () => m.openTooltip());
      });
    }
  }

  backToDiocese() {
    this.selectedFaritra = null;
    this.pins.forEach(m => m.closeTooltip());
    if (this.selectedDiocese) this.selectDiocese(this.selectedDiocese);
  }

  backToAll() {
    this.selectedDiocese = null;
    this.selectedFaritra = null;
    this.zone.runOutsideAngular(() => {
      this.districtLayer?.setStyle(f => this.districtStyle(f));
      this.pins.forEach(m => m.closeTooltip());
      if (this.homeBounds) this.map?.flyToBounds(this.homeBounds, { padding: [10, 10], duration: 0.6 });
    });
  }
}
