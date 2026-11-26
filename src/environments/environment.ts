export const environment = {
  production: false,
  // Único punto de entrada: el API Gateway.
  // Localhost (misma máquina): backend y frontend corren en el mismo PC.
  apiUrl: 'http://localhost:8080/api',
  chatWsUrl: 'ws://localhost:8080/api/cursos/ws',
  services: {
    auth:      'http://localhost:8080/api/auth',
    cursos:    'http://localhost:8080/api/cursos',
    usuarios:  'http://localhost:8080/api/auth',    // usuarios lives in auth-service
    analytics: 'http://localhost:8080/api/analytics',
    busqueda:  'http://localhost:8080/api/search'
  }
};
