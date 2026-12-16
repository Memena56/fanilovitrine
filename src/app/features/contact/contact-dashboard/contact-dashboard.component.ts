import { AdminShellComponent } from '../../../shared/components/admin-shell/admin-shell.component';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContactService, Contact } from '../contact.service';
import { AuthService } from '../../../core/auth.service';
import { ConfirmService } from '../../../shared/components/confirm-dialog/confirm.service';

@Component({
  selector: 'app-contact-dashboard',
  imports: [CommonModule, FormsModule, AdminShellComponent],
  standalone: true,
  templateUrl: './contact-dashboard.component.html',
  styleUrl: './contact-dashboard.component.css'
})
export class ContactDashboardComponent implements OnInit {
  contacts: Contact[] = [];
  filteredContacts: Contact[] = [];

  selectedFait: string = 'all';
  selectedStatus: string = 'all';
  sortOrder: 'asc' | 'desc' = 'desc';

  readonly faitFilters = [
    { value: 'all', label: 'Antony rehetra' },
    { value: 'fampahafantarana', label: 'Fampahafantarana' },
    { value: 'fitorohana', label: 'Fitorohana' },
    { value: 'fitoriana', label: 'Fitoriana' },
  ];
  readonly statusFilters = [
    { value: 'all', label: 'Hafatra rehetra' },
    { value: 'traite', label: 'Vita' },
    { value: 'non-traite', label: 'Tsy mbola vita' },
  ];

  /** Colour of the left border, by reason. */
  faitColor(fait: string): string {
    return fait === 'fitoriana' ? '#E05555' : fait === 'fitorohana' ? '#EF9F27' : '#378ADD';
  }

  countBy(fait: string): number {
    return fait === 'all' ? this.contacts.length : this.contacts.filter(c => c.fait === fait).length;
  }

  constructor(
    private contactService: ContactService,
    private authService: AuthService,
    private confirm: ConfirmService
  ) {}

  ngOnInit(): void {
    this.loadContacts();
  }

  loadContacts() {
    this.contactService.getContacts().subscribe({
      next: (data) => {
        this.contacts = data;
        this.applyFilters();
      },
      error: (err) => {
        console.error('Erreur lors du chargement des contacts:', err);
      },
    });
  }

  applyFilters() {
    let filtered = [...this.contacts];

    if (this.selectedFait !== 'all') {
      filtered = filtered.filter(c => c.fait === this.selectedFait);
    }

    if (this.selectedStatus !== 'all') {
      filtered = filtered.filter(c => c.status === this.selectedStatus);
    }

    filtered.sort((a, b) => {
      const dateA = new Date(a.createdAt || '').getTime();
      const dateB = new Date(b.createdAt || '').getTime();
      return this.sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
    });

    this.filteredContacts = filtered;
  }

  async toggleStatus(contact: Contact) {
    const newStatus = contact.status === 'traite' ? 'non-traite' : 'traite';
    const label = newStatus === 'traite' ? 'Traité' : 'Non traité';
    if (!(await this.confirm.ask({ title: `Hovaina ho "${label}" ve ity tatitra ity?`, confirm: 'Eny, ovay' }))) return;
    this.contactService.updateContact(contact._id!, { status: newStatus }).subscribe({
      next: (updated) => {
        contact.status = updated.status;
        this.applyFilters();
      },
      error: (err) => console.error('Erreur mise à jour:', err),
    });
  }

  async deleteContact(contact: Contact) {
    if (await this.confirm.delete('ity tatitra ity')) {
      this.contactService.deleteContact(contact._id!).subscribe({
        next: () => {
          this.contacts = this.contacts.filter(c => c._id !== contact._id);
          this.applyFilters();
        },
        error: (err) => console.error('Erreur suppression:', err),
      });
    }
  }

  logout() {
    this.authService.logout();
  }
}
