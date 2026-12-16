import { Component, inject } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { HeaderComponent } from './shared/components/header/header.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { BreadcrumbComponent } from './shared/components/breadcrum/breadcrum.component';
import { filter } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SeoService } from './core/seo.service';
import { Event } from '../app/features/events/events.service';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    HeaderComponent,
    FooterComponent,
    BreadcrumbComponent,
    CommonModule,
    RouterModule
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  animations: [
    trigger('routeAnimations', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(10px)' }),
        animate('400ms ease', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
      transition(':leave', [
        animate('300ms ease', style({ opacity: 0, transform: 'translateY(-10px)' })),
      ]),
    ]),
  ],
})
export class AppComponent {
  title = 'fanilovitrine';
  showBreadCrumb = true;
  showHeaderFooter = true;

  getOutletState(outlet: any) {
    return outlet.activatedRouteData['animation'] || outlet.isActivated ? outlet.activatedRoute : '';
  }

  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);
  private seo = inject(SeoService);

  constructor() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      const hiddenRoutes = ['', 'ivotoerana', '404', 'login', 'vaovao/dashboard', 'shop/articles-dashboard', 'ivotoerana/dashboard'];
      const currentRoute = this.router.url.split('?')[0].replace(/^\/+/, '');

      // Every admin page ends in "dashboard": no site header, footer or breadcrumb there.
      const isAdmin = /(^|\/)(articles-)?dashboard(\/|$)/.test(currentRoute);

      this.showBreadCrumb = !isAdmin && !hiddenRoutes.some(route => currentRoute === route || currentRoute.startsWith(route + '/'));

      this.showHeaderFooter = !isAdmin;

      let route = this.activatedRoute;
      while (route.firstChild) {
        route = route.firstChild;
      }

      const data = route.snapshot.data;
      const path = currentRoute ? '/' + currentRoute : '/';
      const isPrivate = currentRoute === 'login' || currentRoute.endsWith('dashboard');

      if (data['dynamicTitle'] && data['event']) {
        const event = data['event'] as Event;
        this.seo.set({ title: event.title, description: event.introduction, image: event.photo, path });
      } else {
        // Pages that load their own content (news, products) refine this once loaded.
        const notFound = route.snapshot.routeConfig?.path === '**';
        this.seo.set({ title: data['title'], path, noindex: isPrivate || notFound });
      }
    });
  }
}
