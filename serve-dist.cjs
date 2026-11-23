/**
 * Servidor estático mínimo para el build de producción de LuxRay (PWA).
 * Sirve dist/frontend-web/browser con fallback SPA y MIME correctos,
 * para probar el service worker desde el teléfono (localhost:8090 vía USB).
 *
 *   node serve-dist.mjs
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, 'dist/frontend-web/browser');
const PORT = 8090;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain'
};

http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let filePath = path.join(ROOT, urlPath);

  if (urlPath === '/ngsw-worker.js' || urlPath.includes('ngsw')) {
    res.setHeader('Service-Worker-Allowed', '/');
  }

  fs.stat(filePath, (err, st) => {
    if (!err && st.isFile()) {
      serve(filePath);
    } else if (urlPath === '/index.html' || urlPath.includes('ngsw')) {
      res.writeHead(404, MIME['.txt']);
      res.end('404');
    } else {
      serve(path.join(ROOT, 'index.html')); // fallback SPA
    }
  });

  function serve(p) {
    const ext = path.extname(p).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  }
}).listen(PORT, () => {
  console.log(`LuxRay PWA (prod) sirviendo en http://localhost:${PORT}`);
});
