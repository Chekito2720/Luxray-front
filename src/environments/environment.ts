export const environment = {
  production: false,
  // Único punto de entrada: el API Gateway.
  apiUrl: 'http://localhost:8080/api',
  services: {
    auth:      'http://localhost:8080/api/auth',
    cursos:    'http://localhost:8080/api/cursos',
    usuarios:  'http://localhost:8080/api/auth',    // usuarios me lives in auth-service
    analytics: 'http://localhost:8080/api/analytics',
    busqueda:  'http://localhost:8080/api/search'
  }
};
