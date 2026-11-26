#!/usr/bin/env node
// scripts/set-env.js
// Genera environment.prod.ts inyectando API_URL desde variables de entorno.

const fs = require('fs');
const path = require('path');

/** Quita barras finales sin convertir una URL absoluta en una ruta inválida. */
function sinBarrasFinales(url) {
  return url.replace(/\/+$/, '');
}

/** Une una base y una ruta con exactamente una barra entre ambas. */
function unir(base, segmento) {
  const baseLimpia = sinBarrasFinales(base);
  const segmentoLimpio = String(segmento).replace(/^\/+/, '');
  return baseLimpia ? `${baseLimpia}/${segmentoLimpio}` : `/${segmentoLimpio}`;
}

/**
 * Normaliza API_URL. Docker/Nginx puede usar /api; Vercel necesita una URL
 * HTTPS absoluta al gateway de Render.
 */
function normalizarApiUrl(valor) {
  let apiUrl = (valor || '/api').trim();
  if (!/^(\/|https?:\/\/)/i.test(apiUrl)) {
    apiUrl = 'https://' + apiUrl;
  }
  apiUrl = sinBarrasFinales(apiUrl) || '/';
  if (process.env.VERCEL && !/^https:\/\//i.test(apiUrl)) {
    throw new Error('API_URL debe ser una URL HTTPS absoluta al gateway de Render en Vercel');
  }
  return apiUrl;
}

function construirChatWsUrl(apiUrl) {
  const baseWs = /^https?:\/\//i.test(apiUrl)
    ? apiUrl.replace(/^http/i, 'ws')
    : apiUrl;
  return unir(baseWs, 'cursos/ws');
}

function construirEnvironment(apiUrl) {
  const chatWsUrl = construirChatWsUrl(apiUrl);
  const escapado = valor => valor.replace(/'/g, "\\'");

  return `export const environment = {
  production: true,
  apiUrl: '${escapado(apiUrl)}',
  chatWsUrl: '${escapado(chatWsUrl)}',
  services: {
    auth:      '${escapado(unir(apiUrl, 'auth'))}',
    cursos:    '${escapado(unir(apiUrl, 'cursos'))}',
    usuarios:  '${escapado(unir(apiUrl, 'auth'))}',
    analytics: '${escapado(unir(apiUrl, 'analytics'))}',
    busqueda:  '${escapado(unir(apiUrl, 'search'))}'
  }
};
`;
}

function main() {
  const apiUrl = normalizarApiUrl(process.env.API_URL);
  const envPath = process.env.ENV_OUTPUT_PATH
    ? path.resolve(process.env.ENV_OUTPUT_PATH)
    : path.resolve(__dirname, '../src/environments/environment.prod.ts');
  fs.writeFileSync(envPath, construirEnvironment(apiUrl), 'utf8');
  console.log(`✅ environment.prod.ts generado con API_URL=${apiUrl}`);
}

if (require.main === module) main();

module.exports = {
  construirChatWsUrl,
  construirEnvironment,
  normalizarApiUrl,
  unir
};
