import { Component } from '@angular/core';
import { ComingSoonComponent, ComingSoonLink } from '../../../shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'app-about-dioceses',
  standalone: true,
  imports: [ComingSoonComponent],
  templateUrl: './about-dioceses.component.html',
  styleUrl: './about-dioceses.component.css'
})
export class AboutDiocesesComponent {
  readonly links: ComingSoonLink[] = [
    { label: "Tantaran'ny Fikambanana", path: '/mombamomba/tantara', icon: 'ti-history' },
    { label: 'Rafitra sy Mpikambana', path: '/mombamomba/rafitra', icon: 'ti-sitemap' },
    { label: 'Momba ny Fanilo', path: '/mombamomba', icon: 'ti-info-circle' },
  ];
}
