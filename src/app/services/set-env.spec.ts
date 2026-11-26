import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

describe('scripts/set-env.js - normalización de URLs', () => {
  let temporal: string;

  beforeEach(() => {
    temporal = mkdtempSync(join(tmpdir(), 'luxray-set-env-'));
  });

  afterEach(() => {
    rmSync(temporal, { recursive: true, force: true });
  });

  function generar(apiUrl: string): string {
    const salida = join(temporal, 'environment.prod.ts');
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      API_URL: apiUrl,
      ENV_OUTPUT_PATH: salida
    };
    delete env['VERCEL'];
    execFileSync(process.execPath, [resolve('scripts/set-env.js')], {
      env,
      encoding: 'utf8',
      stdio: 'pipe'
    });
    return readFileSync(salida, 'utf8');
  }

  it('elimina barras duplicadas en API y WebSocket absolutas', () => {
    const contenido = generar('https://gateway.example.test/api/');

    expect(contenido).toContain("apiUrl: 'https://gateway.example.test/api'");
    expect(contenido).toContain("chatWsUrl: 'wss://gateway.example.test/api/cursos/ws'");
    expect(contenido).toContain("auth:      'https://gateway.example.test/api/auth'");
    expect(contenido).not.toContain('/api//');
  });

  it('normaliza también la ruta relativa usada por Nginx', () => {
    const contenido = generar('/api/');

    expect(contenido).toContain("apiUrl: '/api'");
    expect(contenido).toContain("chatWsUrl: '/api/cursos/ws'");
    expect(contenido).not.toContain('/api//');
  });
});
