import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

export interface ComingSoonLink {
  label: string;
  path: string;
  icon: string;
}

/**
 * Shared "under construction" page: shows what the page is about (title, photo, intro)
 * with the construction notice and links so visitors can keep browsing.
 */
@Component({
  selector: 'app-coming-soon',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './coming-soon.component.html',
})
export class ComingSoonComponent {
  @Input() title = '';
  @Input() introduction = '';
  @Input() photo?: string;
  @Input() icon = 'ti-flame';
  @Input() eyebrow = '';
  @Input() links: ComingSoonLink[] = [
    { label: 'Lahasa', path: '/lahasa', icon: 'ti-briefcase' },
    { label: 'Vaovao', path: '/vaovao', icon: 'ti-news' },
    { label: 'Momba ny Fanilo', path: '/mombamomba', icon: 'ti-info-circle' },
  ];
}
