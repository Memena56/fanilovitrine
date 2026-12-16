import { Component, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmService } from './confirm.service';

/** The confirmation window. Placed once in the admin layout. */
@Component({
  standalone: true,
  selector: 'app-confirm-dialog',
  imports: [CommonModule],
  template: `
    <div *ngIf="confirm.current as c" class="fixed inset-0 z-[60] flex items-center justify-center bg-ink-deep/50 p-4" (click)="confirm.answer(false)">
      <div role="alertdialog" aria-modal="true" [attr.aria-label]="c.title"
           class="w-full max-w-md rounded-[1.5rem] bg-white p-6 shadow-2xl sm:p-7" (click)="$event.stopPropagation()">
        <span class="inline-flex h-12 w-12 items-center justify-center rounded-full"
              [ngClass]="c.danger ? 'bg-red-50 text-red-700' : 'bg-lav text-ink'">
          <i class="ti text-2xl" [ngClass]="c.danger ? 'ti-trash' : 'ti-device-floppy'" aria-hidden="true"></i>
        </span>
        <h2 class="mt-4 text-xl font-bold text-ink">{{ c.title }}</h2>
        <p *ngIf="c.message" class="mt-2 whitespace-pre-line text-mute">{{ c.message }}</p>
        <div class="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" class="btn btn-outline" (click)="confirm.answer(false)">Tsia, aoka ihany</button>
          <button type="button" class="btn" [ngClass]="c.danger ? '!border-[#A32D2D] !bg-[#A32D2D] !text-white hover:!bg-[#8a2424]' : 'btn-ink'" (click)="confirm.answer(true)" autofocus>
            {{ c.confirm || 'Eny' }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmDialogComponent {
  constructor(public confirm: ConfirmService) {}

  @HostListener('document:keydown.escape')
  onEscape() { if (this.confirm.current) this.confirm.answer(false); }
}
