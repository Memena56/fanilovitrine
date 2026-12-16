import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/auth.service';

/** Shared layout for the admin dashboards: side menu (top bar on mobile) + content. */
@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './admin-shell.component.html',
})
export class AdminShellComponent {
  @Input() active: 'news' | 'about' | 'shop' | 'ivo' = 'news';

  readonly items = [
    { key: 'news', path: '/vaovao/dashboard', icon: 'ti-news', label: 'Vaovao' },
    { key: 'about', path: '/mombamomba/dashboard', icon: 'ti-info-circle', label: 'Momba ny Fanilo' },
    { key: 'shop', path: '/shop/articles-dashboard', icon: 'ti-shopping-bag', label: 'My Fanilo Shop' },
    { key: 'ivo', path: '/ivotoerana/dashboard', icon: 'ti-shield-heart', label: "Ivotoeran'ny Maherifo" },
  ];

  constructor(private auth: AuthService) {}

  logout() {
    this.auth.logout();
  }
}
