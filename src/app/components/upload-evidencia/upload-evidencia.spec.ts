import { firstValueFrom, of } from 'rxjs';
import { vi } from 'vitest';

import {
  ArchivoPendiente,
  UploadEvidenciaComponent
} from './upload-evidencia';
import { Entrega, EvidenciasService } from '../../services/evidencias.service';
import { AuthService } from '../../services/auth.service';

const LECCION = '11111111-1111-1111-1111-111111111111';

function archivo(tipo: 'FOTO' | 'PDF') {
  return {
    id: `archivo-${tipo}`,
    tipoArchivo: tipo,
    nombreArchivo: `${tipo.toLowerCase()}.${tipo === 'FOTO' ? 'jpg' : 'pdf'}`,
    contentType: tipo === 'FOTO' ? 'image/jpeg' : 'application/pdf',
    tamanoBytes: 128,
    url: `https://storage.test/${tipo.toLowerCase()}`,
    creadoEn: '2026-11-26T10:00:00'
  };
}

function entregaBase(estado: Entrega['estado'] = 'PENDIENTE'): Entrega {
  return {
    id: 'entrega-1',
    usuarioId: 'alumno-1',
    leccionId: LECCION,
    leccionTitulo: 'Actividad',
    cursoId: 'curso-1',
    cursoTitulo: 'Curso',
    version: 1,
    estado,
    archivos: [archivo('FOTO'), archivo('PDF')],
    retroalimentacion: null,
    puntuacion: null,
    criterios: [],
    creadoEn: '2026-11-26T10:00:00',
    revisadaEn: null
  };
}

describe('UploadEvidenciaComponent - reemplazo explícito', () => {
  let evidencias: any;
  let component: UploadEvidenciaComponent;
  let notificarCambio: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    notificarCambio = vi.fn();
    evidencias = {
      listar: vi.fn(() => of({ success: true, data: [entregaBase()], message: 'ok' })),
      obtenerListaCotejo: vi.fn(() => of({ success: true, data: [], message: 'ok' })),
      iniciar: vi.fn(() => of({
        success: true,
        data: {
          uploadId: 'upload-1',
          clave: 'evidencias/foto.jpg',
          tamanoParte: 5_242_880,
          partes: [{ numeroParte: 1, url: 'https://storage.test/presigned', tamanoBytes: 128 }]
        },
        message: 'ok'
      })),
      subirParte: vi.fn(async () => 'etag-1'),
      completar: vi.fn((_leccionId: string, payload: any) => {
        const archivos = payload.tipoArchivo === 'FOTO'
          ? [archivo('FOTO')]
          : [archivo('FOTO'), archivo('PDF')];
        return of({
          success: true,
          data: {
            ...entregaBase(payload.tipoArchivo === 'PDF' ? 'PENDIENTE' : 'INCOMPLETA'),
            id: 'entrega-2',
            version: 2,
            archivos
          },
          message: 'ok'
        });
      }),
      cancelar: vi.fn(() => of({ success: true, data: null, message: 'ok' })),
      partirBlob: (blob: Blob) => [blob],
      primera: async (observable: any) => firstValueFrom(observable),
      notificarCambio
    };

    const auth = {
      usuario: () => ({ id: 'alumno-1', rol: 'USER' })
    } as unknown as AuthService;

    component = new UploadEvidenciaComponent(evidencias as EvidenciasService, auth);
    component.leccionId = LECCION;
    component.ngOnInit();
  });

  afterEach(() => component.ngOnDestroy());

  function seleccionar(tipo: 'FOTO' | 'PDF'): void {
    const esFoto = tipo === 'FOTO';
    const file = new File(
      [new Uint8Array([1, 2, 3, 4])],
      esFoto ? 'nueva-foto.jpg' : 'nuevo.pdf',
      { type: esFoto ? 'image/jpeg' : 'application/pdf' }
    );
    const input = { files: [file], value: 'selected' };
    const event = { target: input } as unknown as Event;
    if (esFoto) component.abrirSelectorFoto(event);
    else component.abrirSelectorPdf(event);
  }

  it('reconcilia la aprobación recibida al refrescar el historial', () => {
    evidencias.listar.mockReturnValue(of({
      success: true,
      data: [entregaBase('APROBADA')],
      message: 'ok'
    }));
    const estados: any[] = [];
    component.entregaCambiada.subscribe(estado => estados.push(estado));

    component.cargarEvidencias(LECCION);

    expect(estados.at(-1)).toMatchObject({
      leccionId: LECCION,
      puedeCompletar: true,
      enRevision: false,
      completada: true
    });
  });

  it('no solicita multipart ni crea versión al seleccionar sólo un archivo', () => {
    seleccionar('FOTO');

    expect(component.pendientesReemplazo).toHaveLength(1);
    expect(component.puedeConfirmarReemplazo).toBe(false);
    expect(evidencias.iniciar).not.toHaveBeenCalled();
    expect(evidencias.completar).not.toHaveBeenCalled();
  });

  it('exige foto y PDF y sólo sube después de la confirmación explícita', async () => {
    seleccionar('FOTO');
    seleccionar('PDF');

    expect(component.pendientesReemplazo.map(a => a.tipo)).toEqual(['FOTO', 'PDF']);
    expect(component.puedeConfirmarReemplazo).toBe(true);
    expect(evidencias.iniciar).not.toHaveBeenCalled();

    await component.confirmarReemplazo();

    expect(evidencias.iniciar).toHaveBeenCalledTimes(2);
    expect(evidencias.completar).toHaveBeenCalledTimes(2);
    expect(notificarCambio).toHaveBeenCalledWith(LECCION, 'REEMPLAZO');
    expect(component.pendientesReemplazo).toHaveLength(0);
  });

  it('conserva el archivo pendiente y permite cancelarlo antes de confirmar', () => {
    seleccionar('FOTO');

    const pendiente = component.pendienteDe('FOTO') as ArchivoPendiente;
    expect(pendiente.blob.size).toBe(4);
    expect(component.puedeCancelarReemplazo).toBe(true);

    component.cancelarReemplazo();

    expect(component.pendientesReemplazo).toHaveLength(0);
    expect(evidencias.iniciar).not.toHaveBeenCalled();
  });
});
