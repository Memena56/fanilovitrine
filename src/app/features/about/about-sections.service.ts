import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/** One tile of the "Momba ny Fanilo" page, stored in the database. */
export interface AboutSection {
  _id: string;
  title: string;
  text: string;
  image: string;
  link: string;
  icon: string;
  contain?: boolean;
  order: number;
  body?: string;
  custom?: boolean;
}

@Injectable({ providedIn: 'root' })
export class AboutSectionsService {
  private readonly url = `${environment.apiUrl}/about-sections`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<AboutSection[]> {
    return this.http.get<AboutSection[]>(this.url);
  }

  getOne(id: string): Observable<AboutSection> {
    return this.http.get<AboutSection>(`${this.url}/${id}`);
  }

  create(data: Partial<AboutSection>): Observable<AboutSection> {
    return this.http.post<AboutSection>(this.url, data);
  }

  remove(id: string): Observable<unknown> {
    return this.http.delete(`${this.url}/${id}`);
  }

  update(id: string, data: Partial<AboutSection>): Observable<AboutSection> {
    return this.http.put<AboutSection>(`${this.url}/${id}`, data);
  }
}
