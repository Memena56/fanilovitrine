import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EventsService } from '../events.service';
import { ActivatedRoute, RouterModule } from '@angular/router';

interface Card {
  image: string;
  title: string;
  content: string;
}

@Component({
  selector: 'app-traikefa-mampitombo-talenta-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './traikefa-mampitombo-talenta-detail.component.html',
  styleUrls: ['./traikefa-mampitombo-talenta-detail.component.css']
})

export class TraikefaMampitomboTalentaDetailComponent {
  introduction = '';
  title = '';
  photo = '';
  location = '';
  cards : Card[] = [];

  constructor(
    private eventService: EventsService,
    private route: ActivatedRoute
  ){}
  ngOnInit(){
    this.route.params.subscribe(params => {
      const slug = params['slug'];
      this.eventService.getEvent(slug).subscribe(event => {
        this.title = event.title;
        this.introduction = event.introduction;
        this.photo = event.photo || '';
        this.location = event.location || '';
        if (typeof event.content === 'string') {
        try {
          this.cards = JSON.parse(event.content) as Card[];
        } catch (e) {
          console.error('Erreur parsing content JSON:', e);
          this.cards = [];
        }
        } else if (Array.isArray(event.content)) {
          this.cards = event.content as Card[];
        } else {
          this.cards = [];
        }
      });
    });

  }

  /** Programme shown in the large panel. */
  active = 0;

  get prevIndex(): number { return (this.active - 1 + this.cards.length) % this.cards.length; }
  get nextIndex(): number { return (this.active + 1) % this.cards.length; }

  select(i: number) {
    this.active = (i + this.cards.length) % this.cards.length;
    // On phones the panel is below the tabs: bring it into view.
    if (window.innerWidth < 1024) {
      setTimeout(() => document.getElementById('tmt-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  /** Short name for the logo buttons: the code in brackets in the title ("... (FBM)"),
   *  else the code in the logo file name (GPN_15cm.png -> GPN), else the title. */
  shortName(c: Card): string {
    const inBrackets = (c.title || '').match(/\(([A-Za-z]{2,8})\)/);
    if (inBrackets) return inBrackets[1];
    if (c.title && c.title.length <= 10) return c.title;
    const file = (c.image || '').split('/').pop() || '';
    const code = file.split(/[_.]/)[0];
    return /^[A-Z]{2,6}$/.test(code) ? code : c.title;
  }
}
