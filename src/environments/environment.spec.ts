import { environment as devEnv } from './environment';
import { environment as prodEnv } from './environment.prod';

/**
 * Valida que los environments del frontend coinciden con el gateway
 * y las rutas del backend (ver docker-compose.yml y backend/README.md):
 *
 *   Gateway: http://localhost:8080/api
 *   /api/auth, /api/cursos, /api/analytics  (prefijos del gateway)
 */
describe('environment ↔ backend (coherencia de URLs)', () => {
  describe('environment.ts (desarrollo)', () => {
    it('production = false', () => {
      expect(devEnv.production).toBe(false);
    });

    it('apiUrl apunta al gateway en :8080', () => {
      expect(devEnv.apiUrl).toBe('http://localhost:8080/api');
    });

    it('auth service usa /api/auth (ruta del auth-service vía gateway)', () => {
      expect(devEnv.services.auth).toBe('http://localhost:8080/api/auth');
    });

    it('cursos service usa /api/cursos (ruta del cursos-service vía gateway)', () => {
      expect(devEnv.services.cursos).toBe('http://localhost:8080/api/cursos');
    });

    it('analytics service usa /api/analytics (ruta del analytics-service vía gateway)', () => {
      expect(devEnv.services.analytics).toBe('http://localhost:8080/api/analytics');
    });

    it('usuarios reutiliza el auth-service (usuarios vive en auth-service)', () => {
      expect(devEnv.services.usuarios).toBe(devEnv.services.auth);
    });
  });

  describe('environment.prod.ts (producción)', () => {
    it('production = true', () => {
      expect(prodEnv.production).toBe(true);
    });

    it('apiUrl es relativo al mismo origen (/api) — sin URL hardcoded', () => {
      expect(prodEnv.apiUrl).toBe('/api');
    });

    it('todos los services están definidos (no hay undefined)', () => {
      expect(prodEnv.services.auth).toBeDefined();
      expect(prodEnv.services.cursos).toBeDefined();
      expect(prodEnv.services.usuarios).toBeDefined();
      expect(prodEnv.services.analytics).toBeDefined();
    });
  });
});
