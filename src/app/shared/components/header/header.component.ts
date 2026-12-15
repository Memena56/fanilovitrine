import { Component, ElementRef, HostListener, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { NewsService, News } from '../../../features/news/news.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent implements OnInit {
  isMobileMenuOpen = false;
  currentRoute = '';
  /** Latest news, shown in the small bar above the header. */
  latestNews: News | null = null;

  readonly links = [
    { path: '/mombamomba', label: 'Momba ny Fanilo' },
    { path: '/lahasa', label: 'Lahasa' },
    { path: '/vaovao', label: 'Vaovao' },
    { path: '/shop', label: 'My Fanilo Shop' },
  ];

  @ViewChild('mobileMenuButton') mobileMenuButton!: ElementRef;
  @ViewChild('mobileMenuContent') mobileMenuContent!: ElementRef;

  constructor(private router: Router, private newsService: NewsService) {
    this.currentRoute = this.router.url;
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      this.currentRoute = this.router.url;
      this.closeMobileMenu();
    });
  }

  ngOnInit(): void {
    this.newsService.getLatestNews().subscribe({
      next: (items) => (this.latestNews = items?.length ? items[0] : null),
      error: () => (this.latestNews = null),
    });
  }

  isActive(path: string): boolean {
    const url = this.currentRoute.split('?')[0];
    return url === path || url.startsWith(path + '/');
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (
      this.isMobileMenuOpen &&
      (!this.mobileMenuButton || !this.mobileMenuButton.nativeElement.contains(event.target as Node)) &&
      (!this.mobileMenuContent || !this.mobileMenuContent.nativeElement.contains(event.target as Node))
    ) {
      this.closeMobileMenu();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.closeMobileMenu();
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMobileMenu() {
    this.isMobileMenuOpen = false;
  }
}
