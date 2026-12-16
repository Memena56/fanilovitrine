import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AdminShellComponent } from '../../../shared/components/admin-shell/admin-shell.component';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm.service';
import { AboutService, Gouvernance } from '../about.service';

type Role = 'commissaire' | 'aumonier';

interface Form {
  id: string | null;
  name: string;
  startYear: number | null;
  endYear: number | null;
  photo: string;
  file?: File;
  preview?: string;
}

/** Admin: add, change and remove the Filoha Iombonana and the Pretra Aomonie. */
@Component({
  standalone: true,
  selector: 'app-leaders-dashboard',
  imports: [CommonModule, FormsModule, RouterModule, AdminShellComponent],
  templateUrl: './leaders-dashboard.component.html',
})
export class LeadersDashboardComponent implements OnInit {
  readonly roles: { key: Role; label: string; one: string }[] = [
    { key: 'commissaire', label: 'Filoha Iombonana', one: 'Filoha Iombonana' },
    { key: 'aumonier', label: 'Pretra Aomonie', one: 'Pretra Aomonie' },
  ];
  role: Role = 'commissaire';
  all: Gouvernance[] = [];
  form: Form | null = null;
  saving = false;
  error = '';
  readonly thisYear = new Date().getFullYear();

  constructor(private about: AboutService, private http: HttpClient, private confirm: ConfirmService) {}

  get roleLabel() { return this.roles.find(r => r.key === this.role)!.one; }

  /** Selected list, most recent first. */
  get list(): Gouvernance[] {
    return this.all.filter(g => g.role === this.role).sort((a, b) => b.startYear - a.startYear);
  }

  ngOnInit(): void { this.load(); }

  load() {
    this.about.getGouvernances().subscribe({
      next: l => { this.all = l; this.error = ''; },
      error: () => this.error = 'Tsy voaangona ny lisitra. Andramo indray.',
    });
  }

  /** Small face-centred photo (same crop as the public page). */
  thumb(url?: string): string {
    if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url || '';
    return url.replace('/upload/', '/upload/c_fill,g_face,ar_4:5,w_160,q_auto,f_auto/');
  }

  startNew() {
    this.form = { id: null, name: '', startYear: this.thisYear, endYear: null, photo: '' };
  }

  edit(g: Gouvernance) {
    this.form = { id: g._id, name: g.name, startYear: g.startYear, endYear: g.endYear ?? null, photo: g.photo || '' };
  }

  onFile(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file || !this.form) return;
    this.form.file = file;
    this.form.preview = URL.createObjectURL(file);
  }

  get formError(): string {
    const f = this.form;
    if (!f) return '';
    if (!f.name.trim()) return 'Soraty ny anarana.';
    if (!f.startYear || f.startYear < 1900 || f.startYear > this.thisYear + 1) return 'Diso ny taona nanombohana.';
    if (f.endYear != null && (f.endYear < f.startYear || f.endYear > this.thisYear + 1)) return 'Diso ny taona niafarana.';
    return '';
  }

  async save() {
    const f = this.form;
    if (!f || this.formError) return;
    const years = `${f.startYear} – ${f.endYear ?? 'ankehitriny'}`;
    const ok = f.id
      ? await this.confirm.save(`"${f.name.trim()}"`, `${this.roleLabel}, ${years}.\nHiseho avy hatrany eo amin'ny tranonkala ny fanovana.`)
      : await this.confirm.ask({ title: `Ampidirina ve "${f.name.trim()}"?`, message: `${this.roleLabel}, ${years}.`, confirm: 'Eny, ampidiro' });
    if (!ok) return;
    this.saving = true;
    try {
      let photo = f.photo;
      if (f.file) {
        const form = new FormData();
        form.append('files', f.file);
        photo = (await firstValueFrom(this.http.post<{ urls: string[] }>(`${environment.apiUrl}/upload`, form))).urls[0];
      }
      const data = { name: f.name.trim(), startYear: Number(f.startYear), endYear: f.endYear == null ? null : Number(f.endYear), photo, role: this.role } as any;
      if (f.id) await firstValueFrom(this.about.updateGouvernance(f.id, data));
      else await firstValueFrom(this.about.createGouvernance(data));
      this.form = null;
      this.load();
    } catch (err) {
      console.error(err);
      alert('Nisy olana, tsy voatahiry.');
    } finally {
      this.saving = false;
    }
  }

  async remove(g: Gouvernance) {
    if (!(await this.confirm.delete(`"${g.name}"`, `${this.roleLabel}, ${g.startYear} – ${g.endYear ?? 'ankehitriny'}. Tsy azo averina intsony izany.`))) return;
    try {
      await firstValueFrom(this.about.deleteGouvernance(g._id));
      if (this.form?.id === g._id) this.form = null;
      this.load();
    } catch (err) {
      console.error(err);
      alert('Tsy voafafa.');
    }
  }
}
