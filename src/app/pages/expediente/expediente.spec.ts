import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';

import { ExpedienteComponent } from './expediente';
import { Entrega, EvidenciasService } from '../../services/evidencias.service';

function entrega(
  id: string,
  leccionId: string,
  version: number,
  estado: Entrega['estado']
): Entrega {
  return {
    id,
    usuarioId: 'alumno-1',
    leccionId,
    leccionTitulo: `Actividad ${leccionId}`,
    cursoId: 'curso-1',
    cursoTitulo: 'Curso',
    version,
    estado,
    archivos: [],
    retroalimentacion: null,
    puntuacion: estado === 'APROBADA' ? 90 : null,
    criterios: [],
    creadoEn: '2026-11-26T10:00:00',
    revisadaEn: null
  };
}

describe('ExpedienteComponent - resumen de versiones vigentes', () => {
  it('cuenta sólo una versión no SUPERADA por actividad', async () => {
    const lista = [
      entrega('v2', 'leccion-1', 2, 'APROBADA'),
      entrega('v1', 'leccion-1', 1, 'SUPERADA'),
      entrega('v3', 'leccion-2', 1, 'PENDIENTE')
    ];
    const evidencias = {
      cambios$: new Subject(),
      expediente: vi.fn(() => of({ success: true, data: lista, message: 'ok' }))
    };

    await TestBed.configureTestingModule({
      imports: [ExpedienteComponent],
      providers: [{ provide: EvidenciasService, useValue: evidencias }]
    }).compileComponents();

    const fixture = TestBed.createComponent(ExpedienteComponent);
    const componente = fixture.componentInstance;
    componente.ngOnInit();

    expect(componente.total()).toBe(2);
    expect(componente.aprobadas()).toBe(1);
    expect(componente.grupos()[0].entregas).toHaveLength(3);
  });
});
