import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AdminShellComponent } from '../../../shared/components/admin-shell/admin-shell.component';
import { EventsService, Event } from '../events.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm.service';

interface Item {
  title: string;
  content: string;
  image: string;
  file?: File;
  preview?: string;
  open?: boolean;
}

/** The activities whose items (programmes, hetsika) are edited here. */
const EDITABLE = [
  { slug: 'traikefa-mampitombo-talenta', label: 'Traikefa Mampitombo Talenta', imageLabel: 'Logo' },
  { slug: 'hetsika-iraisam-pirenena', label: 'Hetsika iraisam-pirenena', imageLabel: 'Sary' },
];

/** Admin: add, change, reorder and remove the items of Traikefa and Hetsika. */
@Component({
  standalone: true,
  selector: 'app-events-dashboard',
  imports: [CommonModule, FormsModule, RouterModule, AdminShellComponent],
  templateUrl: './events-dashboard.component.html',
})
export class EventsDashboardComponent implements OnInit {
  readonly tabs = EDITABLE;
  activeSlug = EDITABLE[0].slug;
  events: Record<string, Event> = {};
  items: Item[] = [];
  dirty = false;
  saving = false;
  savedNote = false;
  error = '';

  constructor(private eventsService: EventsService, private http: HttpClient, private confirm: ConfirmService) {}

  /** Items as last loaded or saved, to tell what changed. */
  private saved: { title: string; content: string; image: string }[] = [];

  get tab() { return this.tabs.find(t => t.slug === this.activeSlug)!; }

  ngOnInit(): void {
    this.eventsService.getEvents().subscribe({
      next: list => {
        for (const e of list) this.events[e.slug] = e;
        this.loadItems();
      },
      error: () => this.error = 'Tsy voaangona ny lahasa. Andramo indray.',
    });
  }

  /** Warn before leaving the page with unsaved changes. */
  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(e: BeforeUnloadEvent) {
    if (this.dirty) e.preventDefault();
  }

  async select(slug: string) {
    if (slug === this.activeSlug) return;
    if (this.dirty && !(await this.confirm.ask({ title: 'Misy fanovana tsy voatahiry', message: 'Ho very ireo fanovana ireo raha miala ianao.', confirm: 'Hiala ihany', danger: true }))) return;
    this.activeSlug = slug;
    this.loadItems();
  }

  loadItems() {
    const e = this.events[this.activeSlug];
    let raw: any = e?.content ?? [];
    if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch { raw = []; } }
    this.items = (Array.isArray(raw) ? raw : []).map((c: any) => ({ title: c.title || '', content: c.content || '', image: c.image || '' }));
    this.saved = this.items.map(i => ({ title: i.title, content: i.content, image: i.image }));
    this.dirty = false;
  }

  changed() { this.dirty = true; }

  async discard() {
    if (await this.confirm.ask({ title: 'Hofoanana ve ny fanovana rehetra?', message: 'Hiverina amin\'ny tahiry farany ny lisitra.', confirm: 'Eny, foanana', danger: true })) this.loadItems();
  }

  add() {
    this.items.push({ title: '', content: '', image: '', open: true });
    this.dirty = true;
    setTimeout(() => document.getElementById('item-' + (this.items.length - 1))?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  async remove(i: number) {
    const name = this.items[i].title || 'ity vaovao ity';
    if (!(await this.confirm.delete(`"${name}"`, 'Ho esorina amin\'ny lisitra izy. Tsy voafafa tanteraka raha tsy tsindrianao "Tehirizina" avy eo.'))) return;
    this.items.splice(i, 1);
    this.dirty = true;
  }

  move(i: number, step: -1 | 1) {
    const j = i + step;
    if (j < 0 || j >= this.items.length) return;
    [this.items[i], this.items[j]] = [this.items[j], this.items[i]];
    this.dirty = true;
  }

  onFile(item: Item, event: Event | any) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    item.file = file;
    item.preview = URL.createObjectURL(file);
    this.dirty = true;
  }

  get invalid(): boolean {
    return this.items.some(i => !i.title.trim() || !i.content.trim());
  }

  /** "2 nampiana, 1 novaina, 1 nesorina" */
  private summary(): string {
    const key = (i: { title: string; content: string; image: string }) => JSON.stringify([i.title, i.content, i.image]);
    const before = new Map(this.saved.map(i => [i.title, key(i)]));
    const titlesNow = new Set(this.items.map(i => i.title));
    const added = this.items.filter(i => !before.has(i.title)).length;
    const changed = this.items.filter(i => before.has(i.title) && (before.get(i.title) !== key(i) || i.file)).length;
    const removed = this.saved.filter(i => !titlesNow.has(i.title)).length;
    const moved = !added && !removed && this.items.some((i, k) => this.saved[k]?.title !== i.title);
    const parts = [
      added && `${added} nampiana`, changed && `${changed} novaina`, removed && `${removed} nesorina`, moved && 'niova ny filaharana',
    ].filter(Boolean);
    return parts.length ? parts.join(', ') : 'fanovana kely';
  }

  async save() {
    const e = this.events[this.activeSlug];
    if (!e || this.invalid) return;
    const removed = this.saved.filter(s => !this.items.some(i => i.title === s.title)).map(s => '• ' + s.title);
    const msg = this.summary() + '.' + (removed.length ? '\n\nHo voafafa:\n' + removed.join('\n') : '') + '\n\nHiseho avy hatrany eo amin\'ny tranonkala.';
    if (!(await this.confirm.ask({ title: `Hotehirizina ve ny fanovana amin'ny ${this.tab.label}?`, message: msg, confirm: 'Eny, tehirizina', danger: removed.length > 0 }))) return;
    this.saving = true;
    try {
      // Upload the new pictures first, in one request.
      const withFiles = this.items.filter(i => i.file);
      if (withFiles.length) {
        const form = new FormData();
        withFiles.forEach(i => form.append('files', i.file!));
        const res = await firstValueFrom(this.http.post<{ urls: string[] }>(`${environment.apiUrl}/upload`, form));
        withFiles.forEach((i, k) => { i.image = res.urls[k]; i.file = undefined; i.preview = undefined; });
      }
      const content = this.items.map(i => ({ title: i.title.trim(), content: i.content, image: i.image }));
      const updated = await firstValueFrom(this.eventsService.updateEvent(e._id, { content: content as any }));
      this.events[this.activeSlug] = updated;
      this.saved = this.items.map(i => ({ title: i.title.trim(), content: i.content, image: i.image }));
      this.dirty = false;
      this.savedNote = true;
      setTimeout(() => this.savedNote = false, 3000);
    } catch (err) {
      console.error(err);
      alert('Nisy olana, tsy voatahiry.');
    } finally {
      this.saving = false;
    }
  }
}
