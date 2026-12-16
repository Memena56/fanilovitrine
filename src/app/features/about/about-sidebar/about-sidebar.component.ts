import { Component } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';
import { AboutSectionsService } from '../about-sections.service';

@Component({
  selector: 'app-about-sidebar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './about-sidebar.component.html',
  styleUrls: ['./about-sidebar.component.css']
})
export class AboutSidebarComponent {
  currentPath: string = '';
  isOpen = false;

  links = [
    { path: 'mombamomba/tantara', label: "Tantaran'ny Fikambanana", icon: 'ti-history' },
    { path: 'mombamomba/mpitondra', label: "Aomonie sy Filoha Iombonana nifandimby", icon: 'ti-users' },
    { path: 'mombamomba/aim-panahy', label: "Lovam-panahin'ny Fikambanana", icon: 'ti-flame' },
    { path: 'mombamomba/rafitra', label: "Rafitra sy Mpikambana", icon: 'ti-sitemap' },
    { path: 'mombamomba/diosezy', label: "Diosezy misy Fanilon'i Madagasikara", icon: 'ti-map-pin' },
    { path: 'lahasa', label: "Lahasan'ny Fikambanana", icon: 'ti-briefcase' }
  ];

  constructor(private router: Router, aboutSections: AboutSectionsService) {
    // The menu follows the tiles edited in admin (the list above shows while they load).
    aboutSections.getAllOrDefault().subscribe({
      next: tiles => {
        if (tiles.length) this.links = tiles.map(t => ({ path: t.link.replace(/^\//, ''), label: t.title, icon: t.icon }));
      },
      error: () => {},
    });

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.currentPath = event.urlAfterRedirects.replace(/^\//, '');
      });

    this.currentPath = this.router.url.replace(/^\//, '');
  }

  get currentLabel(): string {
    return this.links.find(l => l.path === this.currentPath)?.label ?? "Ato amin'ity fizaràna ity";
  }

  navigateTo(path: string) {
    this.isOpen = false;
    this.router.navigateByUrl(path);
  }
}
