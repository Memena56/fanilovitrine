import { Component, OnInit, OnDestroy, ElementRef, ViewChild, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { EventsService, Event } from '../events/events.service';
import { NewsService, News } from '../news/news.service';
import { Router } from '@angular/router';
import { HomeMapComponent } from './home-map/home-map.component';
import { activityIcon, parseCards, ActivityCard } from '../../shared/activity-icons/activity-icons';
// import { DiocesesMapComponent } from '../dioceses-map/dioceses-map.component';
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    HomeMapComponent
    // DiocesesMapComponent
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})

export class HomeComponent implements OnInit, OnDestroy {

  counters = [
  { label: 'totalMembers', value: 0, target: 40000 },
  { label: 'dioceses', value: 0, target: 22 }
  ];
  animationDuration = 2000;

  newsItems: News[] = [];

  /** YouTube videos shown in the "Horonantsary" section. Titles as on the channel. */
  readonly youtubeChannel = 'https://www.youtube.com/@seraserafanilonimadagasikara';
  readonly videos = [
    { id: 'NKM0vEy4lO0', title: "Fizotran'ny Lasy Fanantenana 2025 - Ambanja" },
    { id: '6SX3NjFkQWo', title: "Fanokafana ny Lasy Fanantenana 2025 - Ambanja" },
    { id: 'W-uJHWoTnGw', title: "Fambolen-kazo tao Ivotoerana Sahafanilo Fanilon'i Madagasikara Sadabe" },
    { id: 'djXjJNvhBkE', title: 'Fanomanana Lasy Nasionaly Ambanja 2025' }
  ];
  /** Video open in the big player window (the YouTube player only loads once a video is clicked). */
  openVideo: { title: string; src: SafeResourceUrl } | null = null;

  playVideo(v: { id: string; title: string }): void {
    this.openVideo = {
      title: v.title,
      src: this.sanitizer.bypassSecurityTrustResourceUrl(
        `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0`)
    };
    document.documentElement.style.overflow = 'hidden';
  }

  @HostListener('document:keydown.escape')
  closeVideo(): void {
    if (!this.openVideo) return;
    this.openVideo = null;
    document.documentElement.style.overflow = '';
  }
  events: Event[] = [];
  /** Program logos shown in the strip under the hero (from the 'Traikefa Mampitombo Talenta' cards). */
  programs: ActivityCard[] = [];
  programsTitle = '';

  /* Program logo carousel: one logo big in the middle, the others smaller on each side */
  activeProgram = 0;
  programsPaused = false;
  private programsTimer?: ReturnType<typeof setInterval>;

  /** Short name shown under a logo: the code in the logo's file name (e.g. GPN_15cm_xxx.png → GPN),
   *  or the program's own title when it is already short (Surf Smart, YUNGA). */
  programShortName(p: ActivityCard): string {
    if (p.title && p.title.length <= 10) return p.title;
    const file = (p.image || '').split('/').pop() || '';
    const code = file.split(/[_.]/)[0];
    return /^[A-Z]{2,6}$/.test(code) ? code : p.title;
  }

  /** Position of logo i relative to the one in the middle: 0 = middle, -1/1 = next to it, … */
  programOffset(i: number): number {
    const n = this.programs.length;
    let d = (i - this.activeProgram) % n;
    if (d < 0) d += n;
    if (d > n / 2) d -= n;
    return d;
  }

  programStyle(i: number): Record<string, string> {
    const d = this.programOffset(i);
    const a = Math.abs(d);
    const scale = a === 0 ? 1 : a === 1 ? 0.62 : a === 2 ? 0.42 : 0.3;
    const opacity = a === 0 ? 1 : a === 1 ? 0.8 : a === 2 ? 0.45 : 0;
    return {
      transform: `translateX(calc(-50% + var(--step) * ${d})) scale(${scale})`,
      opacity: String(opacity),
      zIndex: String(30 - a),
      pointerEvents: a > 2 ? 'none' : 'auto',
    };
  }

  showProgram(i: number) {
    this.activeProgram = (i + this.programs.length) % this.programs.length;
    this.startProgramsTimer(); // restart the countdown after a manual choice
  }

  private startProgramsTimer() {
    clearInterval(this.programsTimer);
    if (this.programs.length < 2) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    this.programsTimer = setInterval(() => {
      if (!this.programsPaused && !document.hidden) {
        this.activeProgram = (this.activeProgram + 1) % this.programs.length;
      }
    }, 2800);
  }

  ngOnDestroy(): void {
    clearInterval(this.programsTimer);
    document.documentElement.style.overflow = '';
  }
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
    private router: Router,
    private sanitizer: DomSanitizer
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
        this.activeProgram = 0;
        this.startProgramsTimer();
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
