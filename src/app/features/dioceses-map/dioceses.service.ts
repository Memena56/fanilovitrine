import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Diocese } from './dioceses-map.component';

export interface DioceseRecord extends Diocese { _id: string; }

/** The dioceses with their faritra and fivondronana, stored in the database (edited in admin). */
@Injectable({ providedIn: 'root' })
export class DiocesesService {
  private readonly url = `${environment.apiUrl}/dioceses`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<DioceseRecord[]> {
    return this.http.get<DioceseRecord[]>(this.url);
  }

  update(id: string, data: Pick<Diocese, 'faritra' | 'otherFivondronana'>): Observable<DioceseRecord> {
    return this.http.put<DioceseRecord>(`${this.url}/${id}`, data);
  }
}
