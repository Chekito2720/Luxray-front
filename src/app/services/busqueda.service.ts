import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, map, switchMap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { BusquedaResponse, CursoHit, LeccionHit, ConceptoHit, FaqHit } from '../models/curso.model';

interface SearchHitDTO<T> {
  id: string;
  score: number;
  source: T;
  highlight?: any;
}

interface SearchResponse {
  query: string;
  total: number;
  page: number;
  size: number;
  cursos: SearchHitDTO<CursoHit>[];
  lecciones: SearchHitDTO<LeccionHit>[];
  conceptos: SearchHitDTO<ConceptoHit>[];
  faqs: SearchHitDTO<FaqHit>[];
}

@Injectable({ providedIn: 'root' })
export class BusquedaService {

  private readonly http = inject(HttpClient);
  private readonly BASE = environment.services.busqueda;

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
      .get<{ data: SearchResponse }>(`${this.BASE}`, { params })
      .pipe(
        map(r => this.transform(r?.data)),
        catchError(() => of(this.empty(query)))
      );
  }

  private transform(data: SearchResponse | undefined): BusquedaResponse {
    if (!data) return this.empty('');
    return {
      query: data.query,
      total: data.total,
      cursos: data.cursos.map(h => h.source),
      lecciones: data.lecciones.map(h => h.source),
      conceptos: data.conceptos.map(h => h.source),
      faqs: data.faqs.map(h => h.source)
    };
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
