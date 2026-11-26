import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';

import { RevisionesComponent } from './revisiones';
import { Entrega, EvidenciasService } from '../../services/evidencias.service';
import { AuthService } from '../../services/auth.service';

const ENTREGA_ID = '22222222-2222-2222-2222-222222222222';
const LECCION_ID = '11111111-1111-1111-1111-111111111111';

function archivo(tipo: 'FOTO' | 'PDF') {
  return {
    id: `archivo-${tipo}`,
    tipoArchivo: tipo,
    nombreArchivo: `${tipo.toLowerCase()}.${tipo === 'FOTO' ? 'jpg' : 'pdf'}`,
    contentType: tipo === 'FOTO' ? 'image/jpeg' : 'application/pdf',
    tamanoBytes: 128,
    url: `https://storage.test/${tipo.toLowerCase()}`,
    creadoEn: '2026-11-26T10:00:00'
  };
}

function entregaHistorica(): Entrega {
  return {
    id: ENTREGA_ID,
    usuarioId: 'alumno-1',
    leccionId: LECCION_ID,
    leccionTitulo: 'Actividad',
    cursoId: 'curso-1',
    cursoTitulo: 'Curso',
    version: 1,
    estado: 'APROBADA',
    archivos: [archivo('FOTO'), archivo('PDF')],
    retroalimentacion: 'Buen trabajo',
    puntuacion: 85,
    criterios: [{
      id: 'criterio-historico',
      descripcion: 'Criterio de la lista anterior',
      puntos: 100,
      cumplido: true
    }],
    creadoEn: '2026-11-26T10:00:00',
    revisadaEn: '2026-11-26T11:00:00'
  };
}

describe('RevisionesComponent - historial de lista de cotejo', () => {
  let componente: RevisionesComponent;
  let evidencias: any;

  beforeEach(async () => {
    evidencias = {
      cambios$: new Subject(),
      listarRevisiones: vi.fn(() => of({ success: true, data: [], message: 'ok' })),
      listarActividades: vi.fn(() => of({ success: true, data: [], message: 'ok' })),
      obtenerListaCotejo: vi.fn(() => of({
        success: true,
        data: [{
          id: 'criterio-vigente',
          descripcion: 'Criterio de la lista vigente',
          puntos: 50,
          orden: 1
        }],
        message: 'ok'
      })),
      guardarListaCotejo: vi.fn(() => of({
        success: true,
        data: [{
          id: 'criterio-vigente',
          descripcion: 'Criterio de la lista vigente',
          puntos: 50,
          orden: 1
        }],
        message: 'ok'
      })),
      revisar: vi.fn(() => of({ success: true, data: entregaHistorica(), message: 'ok' }))
    };
    const auth = {
      usuariosPorIds: vi.fn(() => of({ success: true, data: [], message: 'ok' }))
    } as unknown as AuthService;

    await TestBed.configureTestingModule({
      imports: [RevisionesComponent],
      providers: [
        { provide: EvidenciasService, useValue: evidencias },
        { provide: AuthService, useValue: auth }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(RevisionesComponent);
    componente = fixture.componentInstance;
    componente.ngOnInit();
  });

  it('conserva criterios históricos y no recalcula su nota como 0/100', () => {
    componente.abrirRevision(entregaHistorica());

    expect(componente.criteriosHistoricos.map(c => c.id)).toEqual(['criterio-historico']);
    expect(componente.criteriosHistoricos[0].cumplido).toBe(true);
    expect(componente.calificacionActual).toBe(85);
  });

  it('envía el ID estable al guardar una edición de la lista', () => {
    componente.abrirRevision(entregaHistorica());

    componente.guardarLista();

    expect(evidencias.guardarListaCotejo).toHaveBeenCalledWith(LECCION_ID, [{
      id: 'criterio-vigente',
      descripcion: 'Criterio de la lista vigente',
      puntos: 50
    }]);
  });

  it('no reenvía criterios históricos que ya no existen en el servidor', () => {
    componente.abrirRevision(entregaHistorica());

    componente.enviar('APROBADA');

    expect(evidencias.revisar).toHaveBeenCalledWith(ENTREGA_ID, {
      estado: 'APROBADA',
      retroalimentacion: 'Buen trabajo',
      criterios: [{ itemId: 'criterio-vigente', cumplido: false }]
    });
  });
});
