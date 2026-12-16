import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Diocese } from './dioceses-map.component';

export interface DioceseRecord extends Diocese { _id: string; }

/** The dioceses with their faritra and fivondronana, stored in the database (edited in admin). */
@Injectable({ providedIn: 'root' })
export class DiocesesService {
  private readonly url = `${environment.apiUrl}/dioceses`;

  constructor(private http: HttpClient) {}

  /** For admin: the real list, or an error. */
  getAll(): Observable<DioceseRecord[]> {
    return this.http.get<DioceseRecord[]>(this.url);
  }

  /** For visitors: the list, or the copy built into the website if the API does not answer. */
  getAllOrDefault(): Observable<Diocese[]> {
    const builtIn = () => this.http.get<Diocese[]>('/assets/map/fanilo-dioceses.json');
    return this.getAll().pipe(
      catchError(() => builtIn().pipe(map(l => l as DioceseRecord[]))),
    );
  }

  update(id: string, data: Pick<Diocese, 'faritra' | 'otherFivondronana'>): Observable<DioceseRecord> {
    return this.http.put<DioceseRecord>(`${this.url}/${id}`, data);
  }
}
