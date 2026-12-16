import { Injectable } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message?: string;
  /** Text of the confirm button. */
  confirm?: string;
  /** Red button, for deletions. */
  danger?: boolean;
}

interface Pending extends ConfirmOptions { resolve: (ok: boolean) => void; }

/** Asks the admin before a change or a deletion is saved. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  current: Pending | null = null;

  ask(options: ConfirmOptions): Promise<boolean> {
    this.current?.resolve(false);
    return new Promise(resolve => { this.current = { ...options, resolve }; });
  }

  /** Shortcut for saving changes. */
  save(what: string, message?: string) {
    return this.ask({ title: `Hotehirizina ve ny fanovana amin'ny ${what}?`, message, confirm: 'Eny, tehirizina' });
  }

  /** Shortcut for deletions. */
  delete(what: string, message = 'Tsy azo averina intsony izany rehefa voafafa.') {
    return this.ask({ title: `Hofafana ve ${what}?`, message, confirm: 'Eny, fafao', danger: true });
  }

  answer(ok: boolean) {
    const c = this.current;
    this.current = null;
    c?.resolve(ok);
  }
}
