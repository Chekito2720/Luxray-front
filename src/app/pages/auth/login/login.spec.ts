import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { LoginComponent as Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('distingue un 502 de credenciales incorrectas', () => {
    const httpMock = TestBed.inject(HttpTestingController);
    component.email = 'demo@luxray.test';
    component.password = 'Demo1234!';

    component.onLogin();
    httpMock.expectOne(req => req.url.endsWith('/auth/login'))
      .flush('bad', { status: 502, statusText: 'Bad Gateway' });

    expect(component.errorGeneral).toContain('despertando');
    expect(component.errorGeneral).not.toContain('Credenciales incorrectas');
    httpMock.verify();
  });
});
