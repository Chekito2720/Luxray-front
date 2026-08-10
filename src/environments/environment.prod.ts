export const environment = {
  production: true,
  // En Vercel / Railway reemplazar por la URL real del gateway
  // Reemplazar por la URL real del gateway Railway (ej. https://luxray-backend.railway.app)
  apiUrl: 'https://TU-GATEWAY-RAILWAY.api',
  services: {
    auth:      'https://TU-GATEWAY-RAILWAY/api/auth',
    cursos:    'https://TU-GATEWAY-RAILWAY/api/cursos',
    usuarios:  'https://TU-GATEWAY-RAILWAY/api/auth',
    analytics: 'https://TU-GATEWAY-RAILWAY/api/analytics',
    busqueda:  'https://TU-GATEWAY-RAILWAY/api/search'
  }
};
