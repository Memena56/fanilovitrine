import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import  { AboutService, Gouvernance } from '../about.service';
import { AboutSidebarComponent } from '../about-sidebar/about-sidebar.component';

@Component({
  selector: 'app-about-leaders',
  standalone: true,
  imports: [CommonModule, AboutSidebarComponent],
  templateUrl: './about-leaders.component.html',
  styleUrl: './about-leaders.component.css'
})
export class AboutLeadersComponent implements OnInit {
  aumoniers: Gouvernance[] = [];
  commissaires: Gouvernance[] = [];
  loading = true;
  tab: 'commissaire' | 'aumonier' = 'commissaire';

  /** Selected list, most recent first. */
  get list(): Gouvernance[] {
    const l = this.tab === 'commissaire' ? this.commissaires : this.aumoniers;
    return [...l].sort((a, b) => b.startYear - a.startYear);
  }
  get current(): Gouvernance | undefined { return this.list[0]; }
  get others(): Gouvernance[] { return this.list.slice(1); }
  animationClass = 'page-enter';

  /** Portrait version of a photo, cropped around the face by Cloudinary
   *  (so heads are never cut) and resized so phones don't download huge files. */
  portrait(url: string | undefined, width = 600): string {
    if (!url) return '';
    if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
    return url.replace('/upload/', `/upload/c_fill,g_face,ar_4:5,w_${width},q_auto,f_auto/`);
  }

  constructor(private aboutService: AboutService) {}

  ngOnInit(): void {
    setTimeout(() => {
      this.animationClass = 'page-enter page-enter-active';
    }, 50);

    this.aboutService.getGouvernances().subscribe({
      next: (data) => {
        const sorted = data.sort((a,b) => a.startYear - b.startYear);
        this.aumoniers = sorted.filter(g => g.role === 'aumonier');
        this.commissaires = sorted.filter(g => g.role === 'commissaire');
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des leaders:', err);
        this.loading = false;
      }
    });
  }

}
