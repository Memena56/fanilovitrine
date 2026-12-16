import { Component, ElementRef, Input, OnDestroy, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { DiocesesService } from '../../dioceses-map/dioceses.service';
import { Area, faniloAreas, totals } from '../../dioceses-map/map-areas';

/** Shapes file: one simplified outline per district, in the SVG's own coordinates. */
interface HomeShapes {
  width: number;
  height: number;
  borders: string;
  areas: { name: string; diocese: string; d: string }[];
}

/** Same projection as scripts/map/update-areas.py. */
const MINX = 43.15, MAXY = -11.9, C = Math.cos(19 * Math.PI / 180), K = 60;
const project = (lat: number, lng: number): [number, number] => [(lng - MINX) * C * K, (MAXY - lat) * K];

interface HomeMapData {
  width: number;
  height: number;
  land: string;      // SVG path: districts without Fanilo
  fanilo: string;    // SVG path: districts with Fanilo
  borders: string;   // SVG path: diocese borders
  dioceses: { name: string; x: number; y: number; faritra: number }[];
  totals: { dioceses: number; faritra: number; fivondronana: number };
}

/**
 * Home page band (like the world map on wagggs.org): Madagascar with a pin per diocese,
 * diocese buttons and key numbers. Shapes: src/assets/map/madagascar-home.json; dioceses,
 * faritra and fivondronana: the database (same as the full map on /mombamomba/diosezy).
 */
@Component({
  selector: 'app-home-map',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home-map.component.html',
})
export class HomeMapComponent implements OnInit, AfterViewInit, OnDestroy {
  /** Number of members shown in the numbers row (same as the home hero counter). */
  @Input() members = 0;

  data?: HomeMapData;
  hovered: string | null = null;
  inView = false;
  private observer?: IntersectionObserver;

  constructor(private http: HttpClient, private host: ElementRef<HTMLElement>, private diocesesService: DiocesesService) {}

  ngOnInit(): void {
    forkJoin({
      shapes: this.http.get<HomeShapes>('/assets/map/madagascar-home.json'),
      dioceses: this.diocesesService.getAllOrDefault(),
    }).subscribe({
      next: ({ shapes, dioceses }) => {
        const areas: Area[] = shapes.areas.map(a => ({ name: a.name, diocese: a.diocese, polys: toPolys(a.d) }));
        // 0.05 degree (as on the full map) is 3 units here.
        const purple = faniloAreas(dioceses, areas, project, 3);
        this.data = {
          width: shapes.width,
          height: shapes.height,
          borders: shapes.borders,
          land: shapes.areas.filter(a => !purple.has(a.name)).map(a => a.d).join(''),
          fanilo: shapes.areas.filter(a => purple.has(a.name)).map(a => a.d).join(''),
          dioceses: dioceses
            .map(d => { const [x, y] = project(d.seat[0], d.seat[1]); return { name: d.name, x, y, faritra: d.faritra.length }; })
            .sort((a, b) => a.name.localeCompare(b.name)),
          totals: totals(dioceses),
        };
      },
      error: () => this.data = undefined,
    });
  }

  ngAfterViewInit(): void {
    // Pins drop in when the section scrolls into view.
    if (!('IntersectionObserver' in window)) { this.inView = true; return; }
    this.observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { this.inView = true; this.observer?.disconnect(); }
    }, { threshold: 0.25 });
    this.observer.observe(this.host.nativeElement);
  }

  ngOnDestroy(): void { this.observer?.disconnect(); }

  pct(v: number, total: number): string { return (v / total * 100).toFixed(2) + '%'; }
}

/** "M1 2L3 4Z M..." -> [[[ [1,2],[3,4] ]], ...] (one polygon per ring). */
function toPolys(d: string): number[][][][] {
  return d.split('M').filter(Boolean).map(r =>
    [r.replace('Z', '').split('L').map(p => p.trim().split(/\s+/).map(Number))]);
}
