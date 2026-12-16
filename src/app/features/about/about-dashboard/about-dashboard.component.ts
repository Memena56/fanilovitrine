import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AdminShellComponent } from '../../../shared/components/admin-shell/admin-shell.component';
import { AboutSection, AboutSectionsService } from '../about-sections.service';

interface Draft extends AboutSection {
  file?: File;
  preview?: string;
  saving?: boolean;
  saved?: boolean;
}

/** Admin: edit the tiles of the "Momba ny Fanilo" page. */
@Component({
  standalone: true,
  selector: 'app-about-dashboard',
  imports: [CommonModule, FormsModule, RouterModule, AdminShellComponent],
  templateUrl: './about-dashboard.component.html',
})
export class AboutDashboardComponent implements OnInit {
  tiles: Draft[] = [];
  error = '';
  ordering = false;

  constructor(private service: AboutSectionsService, private http: HttpClient) {}

  ngOnInit(): void {
    this.load();
  }

  load() {
    this.service.getAll().subscribe({
      next: t => { this.tiles = t.map(x => ({ ...x })); this.error = ''; },
      error: () => this.error = 'Tsy voaangona ireo sary. Andramo indray.',
    });
  }

  onFile(t: Draft, event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    t.file = file;
    t.preview = URL.createObjectURL(file);
    t.saved = false;
  }

  async save(t: Draft) {
    t.saving = true;
    try {
      let image = t.image;
      if (t.file) {
        const form = new FormData();
        form.append('files', t.file);
        const res = await firstValueFrom(this.http.post<{ urls: string[] }>(`${environment.apiUrl}/upload`, form));
        image = res.urls[0];
      }
      const updated = await firstValueFrom(this.service.update(t._id, {
        title: t.title.trim(), text: t.text.trim(), image, contain: !!t.contain,
      }));
      Object.assign(t, updated, { file: undefined, preview: undefined, saved: true });
    } catch (err) {
      console.error(err);
      alert('Nisy olana, tsy voatahiry.');
    } finally {
      t.saving = false;
    }
  }

  /** Swap a tile with its neighbour and save both positions. */
  async move(i: number, step: -1 | 1) {
    const j = i + step;
    if (j < 0 || j >= this.tiles.length || this.ordering) return;
    this.ordering = true;
    [this.tiles[i], this.tiles[j]] = [this.tiles[j], this.tiles[i]];
    try {
      await Promise.all(this.tiles.map((t, k) =>
        t.order === k ? null : firstValueFrom(this.service.update(t._id, { order: k })).then(() => t.order = k)));
    } catch (err) {
      console.error(err);
      alert('Nisy olana, tsy voatahiry ny filaharana.');
      this.load();
    } finally {
      this.ordering = false;
    }
  }
}
