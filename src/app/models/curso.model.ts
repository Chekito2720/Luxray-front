/**
 * Coincide con `com.luxray.cursos.dto.InscripcionResponse` del backend.
 *
 * El backend actualmente NO retorna `usuarioId` ni un `curso` anidado, sólo
 * `cursoId` y `cursoTitulo`. Marcamos como opcionales los campos auxiliares
 * que sólo existían en la mock data del frontend.
 */
export interface Inscripcion {
  id: string;
  cursoId: string;
  usuarioId?: string;
  cursoTitulo?: string;
  porcentaje: number;
  leccionesCompletadas: number;
  totalLecciones: number;
  proximaLeccion: string;
  curso?: Curso;
}

export interface Curso {
  id: string;
  titulo: string;
  descripcion: string;
  /** 'Basico' | 'Intermedio' | 'Avanzado' (capitalizado, en español) */
  nivel: 'Basico' | 'Intermedio' | 'Avanzado';
  /** 'basico' | 'intermedio' | 'avanzado' (lowercase, útil para clases CSS) */
  nivelKey: string;
  semanas: number;
  estudiantes: number;
  instructor: string;
  rating: number;
  icon: string;
  color: string;
  lecciones?: Leccion[];
  creadoEn?: string;
}

export interface Leccion {
  id: string;
  cursoId: string;
  titulo: string;
  descripcion: string;
  /** En backend se llama `duracion` (string '15:30'). En frontend se usa `duracionMin` por mock. */
  duracion?: string;
  duracionMin?: number;
  orden: number;
  videoUrl?: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

/* ──────────────────────────────────────────────────────────────
   Resultados del buscador interno GET /cursos/buscar?q=
   ────────────────────────────────────────────────────────────── */
export interface BusquedaResponse {
  query: string;
  total: number;
  cursos: CursoHit[];
  lecciones: LeccionHit[];
  conceptos: ConceptoHit[];
  faqs: FaqHit[];
}

export interface CursoHit {
  id: string;
  titulo: string;
  descripcion: string;
  nivel: string;
  nivelKey: string;
  instructor: string;
  snippet: string;
}

export interface LeccionHit {
  id: string;
  cursoId: string;
  cursoTitulo: string;
  titulo: string;
  descripcion: string;
  tipo: string | null;
  snippet: string;
}

export interface ConceptoHit {
  termino: string;
  definicion: string;
  sinonimos: string[];
  temas: string[];
  snippet: string;
}

export interface FaqHit {
  id: string;
  pregunta: string;
  respuesta: string;
  categoria: string;
  snippet: string;
}
