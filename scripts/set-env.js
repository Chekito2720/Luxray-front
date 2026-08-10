#!/usr/bin/env node
// scripts/set-env.js
// Genera environment.prod.ts inyectando API_URL desde variable de entorno (Vercel)

const fs = require('fs');
const path = require('path');

const apiUrl = process.env.API_URL || 'https://luxraydep-copy-copy-copy-production.up.railway.app/api';
const envPath = path.resolve(__dirname, '../src/environments/environment.prod.ts');

const content = `export const environment = {
  production: true,
  apiUrl: '${apiUrl.replace(/'/g, "\\'")}',
  services: {
    auth:      '${apiUrl.replace(/'/g, "\\'")}/auth',
    cursos:    '${apiUrl.replace(/'/g, "\\'")}/cursos',
    usuarios:  '${apiUrl.replace(/'/g, "\\'")}/auth',
    analytics: '${apiUrl.replace(/'/g, "\\'")}/analytics',
    busqueda:  '${apiUrl.replace(/'/g, "\\'")}/search'
  }
};
`;

fs.writeFileSync(envPath, content, 'utf8');
console.log(`✅ environment.prod.ts generado con API_URL=${apiUrl}`);