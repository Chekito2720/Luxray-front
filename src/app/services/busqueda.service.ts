import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, map, switchMap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { ApiResponse, BusquedaResponse } from '../models/curso.model';

@Injectable({ providedIn: 'root' })
export class BusquedaService {

  private readonly http = inject(HttpClient);
  private readonly BASE = environment.services.cursos;

  buscar$(q: Observable<string>, debounce = 220): Observable<BusquedaResponse> {
    return q.pipe(
      debounceTime(debounce),
      distinctUntilChanged(),
      switchMap(query => this.buscar(query))
    );
  }

  buscar(q: string): Observable<BusquedaResponse> {
    const query = (q ?? '').trim();
    if (query.length < 2) {
      return of(this.empty(query));
    }
    const params = new HttpParams().set('q', query);
    return this.http
      .get<ApiResponse<BusquedaResponse>>(`${this.BASE}/buscar`, { params })
      .pipe(
        map(r => r?.data ?? this.empty(query)),
        catchError(() => of(this.empty(query)))
      );
  }

  private empty(q: string): BusquedaResponse {
    return {
      query: q,
      total: 0,
      cursos: [],
      lecciones: [],
      conceptos: [],
      faqs: []
    };
  }
}
