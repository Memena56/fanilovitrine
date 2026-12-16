import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AdminShellComponent } from '../../../shared/components/admin-shell/admin-shell.component';
import { AboutSection, AboutSectionsService } from '../about-sections.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm.service';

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

  constructor(private service: AboutSectionsService, private http: HttpClient, private confirm: ConfirmService) {}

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
    if (!(await this.confirm.save(`"${t.title.trim()}"`, 'Hiseho avy hatrany eo amin\'ny tranonkala ny fanovana.'))) return;
    t.saving = true;
    try {
      let image = t.image;
      if (t.file) {
        const form = new FormData();
        form.append('files', t.file);
        const res = await firstValueFrom(this.http.post<{ urls: string[] }>(`${environment.apiUrl}/upload`, form));
        image = res.urls[0];
      }
      const changes: Partial<AboutSection> = { title: t.title.trim(), text: t.text.trim(), image, contain: !!t.contain };
      if (t.custom) changes.body = (t.body || '').trim();
      const updated = await firstValueFrom(this.service.update(t._id, changes));
      Object.assign(t, updated, { file: undefined, preview: undefined, saved: true });
    } catch (err) {
      console.error(err);
      alert('Nisy olana, tsy voatahiry.');
    } finally {
      t.saving = false;
    }
  }

  /** Form for a new tile (opens its own page). */
  draft: { title: string; text: string; body: string; file?: File; preview?: string } | null = null;
  creating = false;

  startNew() {
    this.draft = { title: '', text: '', body: '' };
    setTimeout(() => document.getElementById('new-tile')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  onDraftFile(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file || !this.draft) return;
    this.draft.file = file;
    this.draft.preview = URL.createObjectURL(file);
  }

  async create() {
    const d = this.draft;
    if (!d || !d.title.trim()) return;
    if (!(await this.confirm.ask({ title: `Ampidirina ve ny sary "${d.title.trim()}"?`, message: 'Hiseho eo amin\'ny pejy Momba ny Fanilo sy ao amin\'ny menu avy hatrany izy.', confirm: 'Eny, ampidiro' }))) return;
    this.creating = true;
    try {
      let image = '';
      if (d.file) {
        const form = new FormData();
        form.append('files', d.file);
        image = (await firstValueFrom(this.http.post<{ urls: string[] }>(`${environment.apiUrl}/upload`, form))).urls[0];
      }
      const tile = await firstValueFrom(this.service.create({ title: d.title.trim(), text: d.text.trim(), body: d.body.trim(), image }));
      this.tiles.push({ ...tile, saved: true });
      this.draft = null;
    } catch (err) {
      console.error(err);
      alert('Nisy olana, tsy voatahiry.');
    } finally {
      this.creating = false;
    }
  }

  async remove(t: Draft) {
    const msg = t.custom
      ? 'Ho voafafa koa ny pejy misy azy. Tsy azo averina intsony izany.'
      : 'Mbola hisy ihany ny pejy misy azy, fa tsy hisy sary na menu mankany aminy intsony.';
    if (!(await this.confirm.delete(`ny sary "${t.title}"`, msg))) return;
    try {
      await firstValueFrom(this.service.remove(t._id));
      this.tiles = this.tiles.filter(x => x !== t);
    } catch (err) {
      console.error(err);
      alert('Tsy voafafa.');
    }
  }

  /** Order changes wait here until the admin saves them. */
  orderChanged = false;

  move(i: number, step: -1 | 1) {
    const j = i + step;
    if (j < 0 || j >= this.tiles.length) return;
    [this.tiles[i], this.tiles[j]] = [this.tiles[j], this.tiles[i]];
    this.orderChanged = this.tiles.some((t, k) => t.order !== k);
  }

  async saveOrder() {
    if (!(await this.confirm.save('filaharan\'ny sary'))) return;
    this.ordering = true;
    try {
      await Promise.all(this.tiles.map((t, k) =>
        t.order === k ? null : firstValueFrom(this.service.update(t._id, { order: k })).then(() => t.order = k)));
      this.orderChanged = false;
    } catch (err) {
      console.error(err);
      alert('Nisy olana, tsy voatahiry ny filaharana.');
      this.load();
    } finally {
      this.ordering = false;
    }
  }

  cancelOrder() {
    this.tiles.sort((a, b) => a.order - b.order);
    this.orderChanged = false;
  }
}
