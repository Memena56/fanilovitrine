import { AfterViewInit, Component, ElementRef, HostListener, NgZone, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, forkJoin } from 'rxjs';
import * as L from 'leaflet';
import { AdminShellComponent } from '../../../shared/components/admin-shell/admin-shell.component';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm.service';
import { DiocesesService, DioceseRecord } from '../dioceses.service';
import { Area, areaOf } from '../map-areas';

interface EditFaritra { name: string; pin?: [number, number]; fivondronana: string[]; newFiv: string; open?: boolean; }

/** Admin: faritra, fivondronana and pins of each diocese, as shown on the maps. */
@Component({
  standalone: true,
  selector: 'app-map-dashboard',
  imports: [CommonModule, FormsModule, RouterModule, AdminShellComponent],
  templateUrl: './map-dashboard.component.html',
  styleUrl: '../dioceses-map.component.css',
})
export class MapDashboardComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapEl') mapEl!: ElementRef<HTMLDivElement>;

  dioceses: DioceseRecord[] = [];
  current: DioceseRecord | null = null;
  faritra: EditFaritra[] = [];
  other: string[] = [];
  newOther = '';
  dirty = false;
  saving = false;
  savedNote = false;
  error = '';
  /** Faritra whose pin is being placed by clicking on the map. */
  placing: EditFaritra | null = null;
  pinWarning = '';

  private map?: L.Map;
  private districtLayer?: L.GeoJSON;
  private pinLayer = L.layerGroup();
  private areas: Area[] = [];

  constructor(private service: DiocesesService, private http: HttpClient, private zone: NgZone, private confirm: ConfirmService) {}

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      this.map = L.map(this.mapEl.nativeElement, { zoomSnap: 0.25, minZoom: 5, maxZoom: 13, attributionControl: false });
      this.map.setView([-19, 47], 5);
      this.pinLayer.addTo(this.map);
      this.map.on('click', e => this.zone.run(() => this.placePin(e.latlng)));
    });
    forkJoin({
      districts: this.http.get<GeoJSON.FeatureCollection>('/assets/map/districts.json'),
      borders: this.http.get<GeoJSON.Feature>('/assets/map/diocese-borders.json'),
      dioceses: this.service.getAll(),
    }).subscribe({
      next: ({ districts, borders, dioceses }) => {
        this.dioceses = dioceses;
        this.areas = districts.features.map(f => ({
          name: (f.properties as any).district, diocese: (f.properties as any).diocese,
          polys: (f.geometry as GeoJSON.MultiPolygon).coordinates as number[][][][],
        }));
        this.zone.runOutsideAngular(() => {
          this.districtLayer = L.geoJSON(districts, { style: f => this.districtStyle(f), interactive: false }).addTo(this.map!);
          L.geoJSON(borders, { style: { color: '#1e3a8a', weight: 1.4 }, interactive: false }).addTo(this.map!);
          this.map!.fitBounds(this.districtLayer.getBounds());
        });
      },
      error: () => this.error = 'Tsy voaangona ny sarintany. Andramo indray.',
    });
  }

  ngOnDestroy(): void { this.map?.remove(); }

  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(e: BeforeUnloadEvent) { if (this.dirty) e.preventDefault(); }

  count(d: DioceseRecord) {
    return d.otherFivondronana.length + d.faritra.reduce((n, f) => n + f.fivondronana.length, 0);
  }

  async open(d: DioceseRecord) {
    if (d === this.current) return;
    if (this.dirty && !(await this.confirm.ask({ title: 'Misy fanovana tsy voatahiry', message: `Ho very ireo fanovana amin'ny Diosezy ${this.current?.name} raha miala ianao.`, confirm: 'Hiala ihany', danger: true }))) return;
    this.current = d;
    this.reset();
    this.zone.runOutsideAngular(() => {
      this.districtLayer?.setStyle(f => this.districtStyle(f));
      const b = L.latLngBounds([]);
      this.districtLayer?.eachLayer(l => {
        const feat = (l as any).feature as GeoJSON.Feature;
        if ((feat.properties as any).diocese === d.name) b.extend((l as L.Polygon).getBounds());
      });
      if (b.isValid()) this.map?.fitBounds(b, { padding: [16, 16] });
    });
  }

  /** Back to what is saved. */
  private reset() {
    const d = this.current!;
    this.faritra = d.faritra.map(f => ({ name: f.name, pin: f.pin ? [f.pin[0], f.pin[1]] : undefined, fivondronana: [...f.fivondronana], newFiv: '' }));
    this.other = [...d.otherFivondronana];
    this.newOther = '';
    this.placing = null;
    this.pinWarning = '';
    this.dirty = false;
    this.drawPins();
  }

  async discard() {
    if (await this.confirm.ask({ title: 'Hofoanana ve ny fanovana rehetra?', message: `Hiverina amin'ny tahiry farany ny Diosezy ${this.current?.name}.`, confirm: 'Eny, foanana', danger: true })) this.reset();
  }

  changed() { this.dirty = true; }

  // ---- faritra ----
  addFaritra() {
    const f: EditFaritra = { name: '', fivondronana: [], newFiv: '', open: true };
    this.faritra.push(f);
    this.dirty = true;
    setTimeout(() => document.getElementById('faritra-' + (this.faritra.length - 1))?.querySelector('input')?.focus());
  }

  async removeFaritra(i: number) {
    const f = this.faritra[i];
    const msg = f.fivondronana.length ? `Miaraka amin'ireo fivondronana ${f.fivondronana.length} ao aminy.` : '';
    if (!(await this.confirm.delete(`ny faritra "${f.name || 'vaovao'}"`, msg + ' Tsy voafafa tanteraka raha tsy tsindrianao "Tehirizina" avy eo.'))) return;
    if (this.placing === f) this.placing = null;
    this.faritra.splice(i, 1);
    this.dirty = true;
    this.drawPins();
  }

  addFiv(list: string[], value: string): boolean {
    const v = value.trim().replace(/\s+/g, ' ');
    if (!v) return false;
    if (list.some(x => x.toLowerCase() === v.toLowerCase())) { alert(`"${v}" efa ao anaty lisitra.`); return false; }
    list.push(v);
    this.dirty = true;
    return true;
  }

  async removeFiv(list: string[], i: number, where: string) {
    if (!(await this.confirm.delete(`ny fivondronana "${list[i]}"`, `Ho esorina amin'ny ${where} izy. Tsy voafafa tanteraka raha tsy tsindrianao "Tehirizina" avy eo.`))) return;
    list.splice(i, 1);
    this.dirty = true;
  }

  // ---- pins ----
  startPlacing(f: EditFaritra) {
    this.placing = this.placing === f ? null : f;
    this.pinWarning = '';
    if (this.placing) this.mapEl.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async removePin(f: EditFaritra) {
    if (!(await this.confirm.delete(`ny pin an'i "${f.name}"`, 'Tsy hiseho eo amin\'ny sarintany intsony ilay faritra.'))) return;
    f.pin = undefined;
    this.dirty = true;
    this.drawPins();
  }

  private placePin(ll: L.LatLng) {
    const f = this.placing;
    if (!f || !this.current) return;
    const a = areaOf(ll.lng, ll.lat, this.areas, 0.05);
    if (!a) { this.pinWarning = 'Tsy ao Madagasikara io toerana io. Tsindrio ao anatin\'ny diosezy.'; return; }
    this.pinWarning = a.diocese === this.current.name ? '' : `Fampitandremana: ao amin'ny distrikan'i ${a.name} (Diosezy ${a.diocese}) io toerana io. Tsy ho volomparasy ny distrika noho izany.`;
    f.pin = [Math.round(ll.lat * 1e4) / 1e4, Math.round(ll.lng * 1e4) / 1e4];
    this.placing = null;
    this.dirty = true;
    this.drawPins();
  }

  private drawPins() {
    this.zone.runOutsideAngular(() => {
      this.pinLayer.clearLayers();
      for (const f of this.faritra) {
        if (!f.pin) continue;
        L.marker(f.pin, {
          icon: L.divIcon({ className: 'fanilo-pin', html: '<i class="ti ti-map-pin-filled"></i>', iconSize: [26, 26], iconAnchor: [13, 25] }),
          interactive: false,
        }).bindTooltip(f.name || 'Faritra vaovao', { permanent: true, direction: 'top', offset: [0, -24], className: 'fanilo-pin-label' })
          .addTo(this.pinLayer);
      }
    });
  }

  private districtStyle(f?: GeoJSON.Feature): L.PathOptions {
    const on = (f?.properties as any)?.diocese === this.current?.name;
    return { color: '#fff', weight: 0.6, fillColor: on ? '#60a5fa' : '#cbd5e1', fillOpacity: on ? 0.8 : 0.5 };
  }

  // ---- save ----
  get invalid(): string {
    const names = this.faritra.map(f => f.name.trim().toLowerCase());
    if (names.some(n => !n)) return 'Misy faritra tsy misy anarana.';
    if (new Set(names).size !== names.length) return 'Misy faritra mitovy anarana.';
    return '';
  }

  private summary(): string {
    const d = this.current!;
    const before = new Map(d.faritra.map(f => [f.name, f]));
    const nowNames = new Set(this.faritra.map(f => f.name.trim()));
    const lines: string[] = [];
    const added = this.faritra.filter(f => !before.has(f.name.trim())).map(f => f.name.trim());
    const removed = d.faritra.filter(f => !nowNames.has(f.name)).map(f => f.name);
    if (added.length) lines.push('Faritra vaovao: ' + added.join(', '));
    if (removed.length) lines.push('Faritra hofafana: ' + removed.join(', '));
    let fivAdded = 0, fivRemoved = 0, pins = 0;
    for (const f of this.faritra) {
      const b = before.get(f.name.trim());
      const old = b ? b.fivondronana : [];
      fivAdded += f.fivondronana.filter(x => !old.includes(x)).length;
      fivRemoved += old.filter(x => !f.fivondronana.includes(x)).length;
      if (b && JSON.stringify(b.pin ?? null) !== JSON.stringify(f.pin ?? null)) pins++;
    }
    for (const r of d.faritra.filter(f => !nowNames.has(f.name))) fivRemoved += r.fivondronana.length;
    fivAdded += this.other.filter(x => !d.otherFivondronana.includes(x)).length;
    fivRemoved += d.otherFivondronana.filter(x => !this.other.includes(x)).length;
    if (fivAdded) lines.push(`Fivondronana vaovao: ${fivAdded}`);
    if (fivRemoved) lines.push(`Fivondronana hofafana: ${fivRemoved}`);
    if (pins) lines.push(`Pin niova: ${pins}`);
    return lines.length ? lines.join('\n') : 'Fanovana kely (anarana na filaharana).';
  }

  async save() {
    const d = this.current;
    if (!d || this.invalid) return;
    const removing = d.faritra.some(f => !this.faritra.some(x => x.name.trim() === f.name));
    if (!(await this.confirm.ask({
      title: `Hotehirizina ve ny fanovana amin'ny Diosezy ${d.name}?`,
      message: this.summary() + '\n\nHiseho avy hatrany eo amin\'ny sarintany sy ny pejy fandraisana.',
      confirm: 'Eny, tehirizina', danger: removing,
    }))) return;
    this.saving = true;
    try {
      const updated = await firstValueFrom(this.service.update((d as any)._id, {
        faritra: this.faritra.map(f => ({ name: f.name.trim(), ...(f.pin ? { pin: f.pin } : {}), fivondronana: f.fivondronana })),
        otherFivondronana: this.other,
      }));
      const i = this.dioceses.indexOf(d);
      this.dioceses[i] = updated;
      this.current = updated;
      this.reset();
      this.savedNote = true;
      setTimeout(() => this.savedNote = false, 3000);
    } catch (err) {
      console.error(err);
      alert('Nisy olana, tsy voatahiry.');
    } finally {
      this.saving = false;
    }
  }
}
