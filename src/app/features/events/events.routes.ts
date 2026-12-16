import { Routes } from "@angular/router";
import { EventsComponent } from "./events.component";
import { EventsDetailComponent } from "./events-detail.component";
import { EventResolver } from "./event.resolver";
import { authGuard } from "../../core/auth.guard";

export const eventsRoutes: Routes = [
    { path: '', component: EventsComponent, data: { title: 'Lahasa - Fanilon\'I Madagasikara' } },
    { path: 'dashboard', canActivate: [authGuard],
        loadComponent: () => import('./events-dashboard/events-dashboard.component').then(m => m.EventsDashboardComponent),
        data: { title: 'Lahasa - Admin' }
    },
    {
        path: ':slug',
        component: EventsDetailComponent,
        resolve: { event: EventResolver },
        data: { dynamicTitle: true }
    }
];
