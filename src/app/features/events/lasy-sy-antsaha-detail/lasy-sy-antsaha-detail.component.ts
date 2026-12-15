import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EventsService, Event } from '../events.service';
import { ComingSoonComponent, ComingSoonLink } from '../../../shared/components/coming-soon/coming-soon.component';
import { activityIcon } from '../../../shared/activity-icons/activity-icons';

@Component({
  selector: 'app-lasy-sy-antsaha-detail',
  standalone: true,
  imports: [ComingSoonComponent],
  templateUrl: './lasy-sy-antsaha-detail.component.html',
  styleUrl: './lasy-sy-antsaha-detail.component.css'
})
export class LasySyAntsahaDetailComponent implements OnInit {
  event?: Event;
  icon = 'ti-flame';
  readonly links: ComingSoonLink[] = [
    { label: 'Lahasa', path: '/lahasa', icon: 'ti-briefcase' },
    { label: 'Vaovao', path: '/vaovao', icon: 'ti-news' },
    { label: 'Momba ny Fanilo', path: '/mombamomba', icon: 'ti-info-circle' },
  ];

  constructor(private route: ActivatedRoute, private eventsService: EventsService) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (!slug) return;
      this.icon = activityIcon(slug);
      this.eventsService.getEvent(slug).subscribe({
        next: (event) => (this.event = event),
        error: () => (this.event = undefined),
      });
    });
  }
}
