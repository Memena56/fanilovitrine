import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AboutSectionsService } from './about-sections.service';

interface Tile { link: string; title: string; text: string; icon: string; image: string; contain?: boolean; }

@Component({
  selector: 'app-about',
  imports: [CommonModule, RouterModule],
  templateUrl: './about.component.html',
  styleUrl: './about.component.css'
})
export class AboutComponent implements OnInit {
  /** Tiles come from the database (edited in admin). */
  sections: Tile[] = [];
  loading = true;

  constructor(private aboutSections: AboutSectionsService) {}

  ngOnInit(): void {
    this.aboutSections.getAllOrDefault().subscribe({
      next: tiles => { this.sections = tiles; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  /** Bento layout on computers: tile 1 is big, tiles 2-3 stack beside it, 4-6 share the row below. */
  tileSize(i: number): string {
    const sizes = [
      'sm:col-span-2 lg:col-span-2 lg:row-span-2',
      'lg:col-span-2',
      'lg:col-span-2',
      'lg:col-span-1',
      'lg:col-span-2',
      'sm:col-span-2 lg:col-span-1',
    ];
    return sizes[i] ?? 'lg:col-span-2';
  }
}
