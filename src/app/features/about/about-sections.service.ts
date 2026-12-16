import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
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

  /** For admin: the real list, or an error. */
  getAll(): Observable<AboutSection[]> {
    return this.http.get<AboutSection[]>(this.url);
  }

  /** For visitors: the list, or the built-in tiles if the API does not answer. */
  getAllOrDefault(): Observable<AboutSection[]> {
    return this.getAll().pipe(
      map(list => list.length ? list : DEFAULT_TILES),
      catchError(() => of(DEFAULT_TILES)),
    );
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

/** Same tiles as first written to the database; shown when the API does not answer. */
const DEFAULT_TILES: AboutSection[] = [
  { _id: 'd1', order: 0, link: '/mombamomba/tantara', title: "Tantaran'ny fikambanana", text: "Fantaro ny niandohana sy ny tantaran'ny Fanilon'I Madagasikara.", icon: 'ti-history', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1760794153/3c1cfaa5-ad44-484f-918e-8a6473df5559_p89zcn.png' },
  { _id: 'd2', order: 1, link: '/mombamomba/mpitondra', title: 'Aomonie sy Filoha Iombonana nifandimby', text: "Hijery ireo Pretra Aomonie sy Filoha Iombonana nifandimby tato amin'ny Fanilon'I Madagasikara.", icon: 'ti-users', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1760788835/IMG_4197_rn0iku.jpg' },
  { _id: 'd3', order: 2, link: '/mombamomba/aim-panahy', title: "Lovam-panahin'ny Fikambanana", text: "Mianara momba ny aim-panahin'ny Fikambanana, ny asa sy ezaka ilozohany sy ny mampiavaka azy manokana.", icon: 'ti-flame', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1759500577/215_1359_t7dznk.jpg' },
  { _id: 'd4', order: 3, link: '/mombamomba/rafitra', title: 'Rafitra sy Mpikambana', text: 'Jereo ny rafitry ny fikambanana sy ireo mpikambana beazina ao.', icon: 'ti-sitemap', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1760789570/Organigramme_j2hyjt.png', contain: true },
  { _id: 'd5', order: 4, link: '/mombamomba/diosezy', title: "Diosezy misy Fanilon'i Madagasikara", text: 'Fantaro ireo diosezy samihafa misy Fanilo manerana an’i Madagasikara.', icon: 'ti-map-pin', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1760792859/Andohalo-Cathedral-in-Antananarivo-Madagascar_osl9t7.webp' },
  { _id: 'd6', order: 5, link: '/lahasa', title: "Lahasan'ny Fikambanana", text: 'Fantaro ny asa sy hetsika ataon’ny Fanilon’i Madagasikara.', icon: 'ti-briefcase', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1759500726/IMG_0174_-_Copie_zl9uzv.jpg' },
];
