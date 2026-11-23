import { bootstrapApplication } from '@angular/platform-browser';
import { config } from './app/app.config';
import { AppComponent } from './app/app';

bootstrapApplication(AppComponent, config)
  .catch(() => console.error('Error al iniciar la aplicación.')); // sin detalles técnicos en consola