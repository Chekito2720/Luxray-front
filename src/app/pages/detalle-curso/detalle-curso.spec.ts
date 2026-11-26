import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { DetalleCursoComponent as DetalleCurso } from './detalle-curso';

describe('DetalleCurso', () => {
  let component: DetalleCurso;
  let fixture: ComponentFixture<DetalleCurso>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetalleCurso],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DetalleCurso);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('DetalleCurso - reconciliación de aprobación atómica', () => {
  function crearComponente() {
    const cursos = {
      getMisCursos: vi.fn(() => of({
        success: true,
        data: [{
          cursoId: 'curso-1',
          leccionesCompletadas: 1,
          totalLecciones: 1,
          porcentaje: 100
        }],
        message: 'ok'
      })),
      marcarLeccionCompletada: vi.fn()
    };
    const component = new DetalleCurso(
      {} as any,
      cursos as any,
      {} as any
    );
    component.cursoId = 'curso-1';
    const leccion = {
      id: 'leccion-1',
      titulo: 'Actividad',
      duracion: '10 min',
      tipo: 'video' as const,
      completada: false
    };
    component.secciones = [{ id: 'seccion-1', titulo: 'Sección', lecciones: [leccion] }];
    component.leccionActiva = leccion;
    return { component, cursos, leccion };
  }

  it('refleja la aprobación del servidor sin escribir avance otra vez', () => {
    const { component, cursos, leccion } = crearComponente();

    component.actualizarRequisitosEntrega({
      leccionId: leccion.id,
      puedeCompletar: true,
      enRevision: false,
      completada: true
    });

    expect(leccion.completada).toBe(true);
    expect(component.progreso.leccionesCompletadas).toBe(1);
    expect(cursos.getMisCursos).toHaveBeenCalledTimes(1);
    expect(cursos.marcarLeccionCompletada).not.toHaveBeenCalled();
  });

  it('ignora clics repetidos y no duplica el progreso local', () => {
    const { component, cursos, leccion } = crearComponente();
    const cambio = {
      leccionId: leccion.id,
      puedeCompletar: true,
      enRevision: false,
      completada: true
    };

    component.actualizarRequisitosEntrega(cambio);
    component.actualizarRequisitosEntrega(cambio);
    component.marcarCompletado();
    component.marcarCompletado();

    expect(component.progreso.leccionesCompletadas).toBe(1);
    expect(cursos.getMisCursos).toHaveBeenCalledTimes(1);
    expect(cursos.marcarLeccionCompletada).not.toHaveBeenCalled();
  });
});
