import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd, ActivatedRoute, RouterModule } from '@angular/router';
import { filter } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

/** Lets a page give the last breadcrumb a readable name (e.g. a page title from the database). */
@Injectable({ providedIn: 'root' })
export class BreadcrumbLabel {
  readonly label$ = new BehaviorSubject<{ url: string; label: string } | null>(null);
  set(url: string, label: string) { this.label$.next({ url, label }); }
}

interface Breadcrumb {
  label: string;
  url: string;
}

@Component({
  standalone: true,
  selector: 'app-breadcrumb',
  templateUrl: './breadcrum.component.html',
  styleUrl: './breadcrum.component.css',
  imports: [
    CommonModule,
    RouterModule
  ]
})
export class BreadcrumbComponent implements OnInit {
  breadcrumbs: Breadcrumb[] = [];

  constructor(private router: Router, private route: ActivatedRoute, private custom: BreadcrumbLabel) {}

  ngOnInit() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.breadcrumbs = this.buildBreadcrumb(this.route.root);
      this.applyCustom();
    });
    this.custom.label$.subscribe(() => this.applyCustom());
  }

  buildBreadcrumb(route: ActivatedRoute, url: string = '', breadcrumbs: Breadcrumb[] = []): Breadcrumb[] {
    const children: ActivatedRoute[] = route.children;

    if (children.length === 0) {
      return breadcrumbs;
    }

    for (const child of children) {
      const routeURL: string = child.snapshot.url.map(segment => segment.path).join('/');
      if (routeURL !== '') {
        url += `/${routeURL}`;
      }

      if (routeURL === '' || routeURL === 'ivotoerana' || routeURL === '404' || routeURL === 'login' || routeURL === 'vaovao/dashboard' || routeURL === 'shop/articles-dashboard') {
        return breadcrumbs;
      }

      const label = this.capitalize(routeURL);

      breadcrumbs.push({ label, url });

      return this.buildBreadcrumb(child, url, breadcrumbs);
    }

    return breadcrumbs;
  }

  private applyCustom() {
    const c = this.custom.label$.value;
    const last = this.breadcrumbs[this.breadcrumbs.length - 1];
    if (c && last && last.url === c.url) last.label = c.label;
  }

  private capitalize(s: string): string {
    if (!s) return '';
    return s
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  }
}
