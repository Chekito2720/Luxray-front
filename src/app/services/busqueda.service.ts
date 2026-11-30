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
  cursos: Array<SearchHitDTO<CursoHit> | CursoHit>;
  lecciones: Array<SearchHitDTO<LeccionHit> | LeccionHit>;
  conceptos: Array<SearchHitDTO<ConceptoHit> | ConceptoHit>;
  faqs: Array<SearchHitDTO<FaqHit> | FaqHit>;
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
      cursos: this.hits(data.cursos),
      lecciones: this.hits(data.lecciones),
      conceptos: this.hits(data.conceptos),
      faqs: this.hits(data.faqs)
    };
  }

  /** Acepta hits planos de cursos-service y el formato histórico {source}. */
  private hits<T>(values: Array<SearchHitDTO<T> | T> | undefined): T[] {
    const result: T[] = [];
    for (const value of values ?? []) {
      const hit = value && typeof value === 'object' && 'source' in value
        ? (value as SearchHitDTO<T>).source
        : value as T;
      if (hit) result.push(hit);
    }
    return result;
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
