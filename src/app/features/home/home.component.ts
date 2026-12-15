import { Component, OnInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { EventsService, Event } from '../events/events.service';
import { NewsService, News } from '../news/news.service';
import { Router } from '@angular/router';
import { activityIcon, parseCards, ActivityCard } from '../../shared/activity-icons/activity-icons';
// import { DiocesesMapComponent } from '../dioceses-map/dioceses-map.component';
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
    // DiocesesMapComponent
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})

export class HomeComponent implements OnInit {

  counters = [
  { label: 'totalMembers', value: 0, target: 40000 },
  { label: 'dioceses', value: 0, target: 22 }
  ];
  animationDuration = 2000;

  newsItems: News[] = [];
  events: Event[] = [];
  /** Program logos shown in the strip under the hero (from the 'Traikefa Mampitombo Talenta' cards). */
  programs: ActivityCard[] = [];
  programsTitle = '';
  readonly activityIcon = activityIcon;

  /* "Ny ataonay" slider */
  @ViewChild('eventsTrack') eventsTrack?: ElementRef<HTMLElement>;
  eventsCanPrev = false;
  eventsCanNext = true;

  scrollEvents(dir: 1 | -1) {
    const el = this.eventsTrack?.nativeElement;
    if (!el) return;
    const card = el.querySelector('a') as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const step = card ? card.offsetWidth + gap : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  }

  updateEventsArrows() {
    const el = this.eventsTrack?.nativeElement;
    if (!el) return;
    this.eventsCanPrev = el.scrollLeft > 4;
    this.eventsCanNext = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
  }

  constructor(
    private newsService: NewsService,
    private eventsService: EventsService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.fetchAndDisplayLatestNews();
    this.fetchEvents();
    this.counters.forEach(counter => this.animateCounter(counter));
  }

  animateCounter(counter: { value: number; target: number }) {
  const startTime = performance.now();
  const duration = this.animationDuration;

  const update = (currentTime: number) => {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    counter.value = Math.floor(progress * counter.target);

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  };

  requestAnimationFrame(update);
  }

  fetchAndDisplayLatestNews(): void {
  this.newsService.getLatestNews().subscribe({
    next: (data) => {
      this.newsItems = data;
    },
    error: (error) => {
      console.error('Error fetching latest news:', error);
    },
  });
}

  fetchEvents(): void {
    this.eventsService.getEvents().subscribe({
      next: (data) => {
        this.events = data.sort((a,b) => a.title.localeCompare(b.title));
        setTimeout(() => this.updateEventsArrows());
        const traikefa = data.find(e => e.slug === 'traikefa-mampitombo-talenta');
        this.programsTitle = traikefa?.title ?? '';
        this.programs = parseCards(traikefa?.content).filter(c => !!c.image);
      },
      error: (error) => {
        console.error('Error fetching events:', error);
      },
    });
  }

  goToNewsDetail(slug: string) {
    this.router.navigate(['/vaovao', slug]);
  }

  get featuredNews(): News | undefined { return this.newsItems[0]; }
  get otherNews(): News[] { return this.newsItems.slice(1, 4); }

  goToEventDetail(slug: string){
    this.router.navigate(['/lahasa', slug]);
  }
}
