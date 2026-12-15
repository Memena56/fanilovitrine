import { Component, ElementRef, Input, OnDestroy, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';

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
 * diocese buttons and key numbers. Data: src/assets/map/madagascar-home.json, made from
 * the same files as the full map on /mombamomba/diosezy.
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

  constructor(private http: HttpClient, private host: ElementRef<HTMLElement>) {}

  ngOnInit(): void {
    this.http.get<HomeMapData>('/assets/map/madagascar-home.json').subscribe({
      next: d => this.data = { ...d, dioceses: [...d.dioceses].sort((a, b) => a.name.localeCompare(b.name)) },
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
