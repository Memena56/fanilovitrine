import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { AboutSidebarComponent } from '../about-sidebar/about-sidebar.component';
import { AboutSection, AboutSectionsService } from '../about-sections.service';
import { BreadcrumbLabel } from '../../../shared/components/breadcrum/breadcrum.component';

/** Page of a tile added from admin: /mombamomba/pejy/:id */
@Component({
  standalone: true,
  selector: 'app-about-page',
  imports: [CommonModule, RouterModule, AboutSidebarComponent],
  templateUrl: './about-page.component.html',
})
export class AboutPageComponent implements OnInit {
  tile?: AboutSection;
  notFound = false;

  constructor(private route: ActivatedRoute, private service: AboutSectionsService, private title: Title, private crumb: BreadcrumbLabel) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(p => {
      this.tile = undefined;
      this.notFound = false;
      this.service.getOne(p.get('id') || '').subscribe({
        next: t => { this.tile = t; this.title.setTitle(`${t.title} - Fanilon'I Madagasikara`); this.crumb.set(t.link, t.title); },
        error: () => this.notFound = true,
      });
    });
  }
}
