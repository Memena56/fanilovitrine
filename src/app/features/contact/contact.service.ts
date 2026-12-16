import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Contact {
  _id?: string;
  genre: 'vavy' | 'lahy' | 'tsy-ambara';
  age: number;
  fivondronana?: string;
  faritra?: string;
  diosezy?: string;
  fait: 'fampahafantarana' | 'fitorohana' | 'fitoriana';
  message: string;
  /** Voice recording, if the person recorded one. Listen through getAudioUrl (admins only). */
  audio?: { format?: string; duration?: number; bytes?: number };
  status?: 'traite' | 'non-traite';
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ContactService {
  private baseApiUrl = environment.apiUrl.replace(/\/$/, '');
  private contactsUrl = `${this.baseApiUrl}/contacts`;

  constructor(private http: HttpClient) {}

  /**
   * Send a report. With a voice recording it goes as form data (the file in "audio");
   * text-only reports stay plain JSON.
   */
  createContact(contactData: Partial<Contact>, audio?: Blob | null): Observable<Pick<Contact, '_id' | 'createdAt'>> {
    if (!audio) return this.http.post<Contact>(this.contactsUrl, contactData);
    const form = new FormData();
    Object.entries(contactData).forEach(([key, value]) => {
      if (value !== undefined && value !== null) form.append(key, String(value));
    });
    const ext = audio.type.includes('mp4') ? 'm4a' : audio.type.includes('ogg') ? 'ogg' : 'webm';
    form.append('audio', audio, `feo.${ext}`);
    return this.http.post<Contact>(this.contactsUrl, form);
  }

  /** Admins only: a short-lived address to play a report's voice recording. */
  getAudioUrl(id: string): Observable<{ url: string; expiresAt: string }> {
    return this.http.get<{ url: string; expiresAt: string }>(`${this.contactsUrl}/${id}/audio`);
  }

  getContacts(): Observable<Contact[]> {
    return this.http.get<Contact[]>(this.contactsUrl);
  }

  getContact(id: string): Observable<Contact> {
    return this.http.get<Contact>(`${this.contactsUrl}/${id}`);
  }

  updateContact(id: string, updateData: Partial<Contact>): Observable<Contact> {
    return this.http.patch<Contact>(`${this.contactsUrl}/${id}`, updateData);
  }

  deleteContact(id: string): Observable<any> {
    return this.http.delete<any>(`${this.contactsUrl}/${id}`);
  }
}
