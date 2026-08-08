import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { BuscarComponent } from './buscar';

describe('BuscarComponent', () => {
  let fixture: ComponentFixture<BuscarComponent>;
  let component: BuscarComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BuscarComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(BuscarComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('crea el componente', () => {
    expect(component).toBeTruthy();
  });

  it('nivelEtiqueta traduce niveles a etiquetas legibles', () => {
    expect(component.nivelEtiqueta('basico')).toBe('Básico');
    expect(component.nivelEtiqueta('intermedio')).toBe('Intermedio');
    expect(component.nivelEtiqueta('avanzado')).toBe('Avanzado');
    expect(component.nivelEtiqueta('desconocido')).toBe('desconocido');
  });

  it('tipoLeccion traduce tipos del backend', () => {
    expect(component.tipoLeccion('VIDEO')).toBe('Video');
    expect(component.tipoLeccion('QUIZ')).toBe('Quiz');
    expect(component.tipoLeccion('LECTURA')).toBe('Lectura');
    expect(component.tipoLeccion(null)).toBe('');
  });

  it('categoriaEtiqueta traduce categorías del FAQ', () => {
    expect(component.categoriaEtiqueta('cursos')).toBe('Cursos');
    expect(component.categoriaEtiqueta('certificados')).toBe('Certificados');
    expect(component.categoriaEtiqueta('xxx')).toBe('xxx');
  });

  it('ejecutar sin query válida deja resultado en null', () => {
    component.ejecutar('a');
    expect(component.resultado()).toBeNull();
  });
});
