import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Client, IMessage } from '@stomp/stompjs';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models/curso.model';
import { AuthService } from './auth.service';

export interface MensajeForo {
  id: string;
  cursoId: string;
  usuarioId: string;
  autorNombre: string;
  autorRol: string;
  contenido: string;
  creadoEn: string;
}

@Injectable({ providedIn: 'root' })
export class ForoService {
  readonly mensajes = signal<MensajeForo[]>([]);
  readonly conexion = signal<'CONECTANDO' | 'CONECTADO' | 'DESCONECTADO'>('DESCONECTADO');
  readonly error = signal('');

  private readonly base = environment.services.cursos;
  private client: Client | null = null;
  private cursoId = '';
  private readonly mensajesPorCurso = new Map<string, MensajeForo[]>();
  private readonly cursoActual = signal('');

  constructor(private http: HttpClient, private auth: AuthService) {
    // El historial y la conexión STOMP pertenecen a una sola cuenta.
    // No se reutilizan al cerrar sesión ni al iniciar otra sesión.
    this.auth.sesionCambiada$.subscribe(() => this.limpiarCache());
  }

  cargarHistorial(cursoId: string): Observable<ApiResponse<MensajeForo[]>> {
    this.activarCurso(cursoId);
    return this.http.get<ApiResponse<MensajeForo[]>>(`${this.base}/${cursoId}/foro`);
  }

  /** Activa un canal y conserva historial independiente por clase. */
  activarCurso(cursoId: string): void {
    this.cursoId = cursoId;
    this.cursoActual.set(cursoId);
    this.mensajes.set(this.ordenar(this.mensajesPorCurso.get(cursoId) ?? []));
  }

  establecerHistorial(cursoId: string, mensajes: MensajeForo[]): void {
    const ordenados = this.ordenar(mensajes);
    this.mensajesPorCurso.set(cursoId, ordenados);
    if (this.cursoActual() === cursoId) {
      this.mensajes.set(ordenados);
    }
  }

  conectar(cursoId: string): void {
    if (typeof window === 'undefined') return;
    this.desconectar();
    this.activarCurso(cursoId);
    this.error.set('');
    this.conexion.set('CONECTANDO');

    const token = this.auth.getToken();
    this.client = new Client({
      brokerURL: this.urlWebSocket(),
      connectHeaders: { Authorization: `Bearer ${token ?? ''}` },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: () => { /* no exponer mensajes ni tokens en consola */ },
      onConnect: () => {
        this.conexion.set('CONECTADO');
        this.error.set('');
        this.client?.subscribe(`/user/queue/chat/${cursoId}`, (message: IMessage) => {
          try {
            this.agregar(cursoId, JSON.parse(message.body) as MensajeForo);
          } catch {
            this.error.set('Se recibió un mensaje con formato inválido.');
          }
        });
      },
      onStompError: (frame) => {
        this.conexion.set('DESCONECTADO');
        this.error.set('No se pudo autenticar el chat. Vuelve a iniciar sesión.');
        console.warn('Error STOMP del foro:', frame.headers['message']);
      },
      onWebSocketClose: () => this.conexion.set('DESCONECTADO'),
      onWebSocketError: () => this.error.set('Canal en tiempo real no disponible; los mensajes se guardarán por HTTP.')
    });
    this.client.activate();
  }

  /**
   * Publica mediante REST para que el servidor confirme la persistencia.
   * El endpoint también emite el mensaje por STOMP, por lo que los demás
   * participantes lo reciben en tiempo real sin depender del canal del emisor.
   */
  enviar(contenido: string): Observable<ApiResponse<MensajeForo>> | void {
    const texto = contenido.trim();
    if (!texto || !this.cursoId) return;

    return this.http.post<ApiResponse<MensajeForo>>(
      `${this.base}/${this.cursoId}/foro`, { contenido: texto }
    );
  }

  agregarPorHttp(cursoId: string, mensaje: MensajeForo): void {
    this.agregar(cursoId, mensaje);
  }

  desconectar(): void {
    const client = this.client;
    this.client = null;
    if (client) {
      const closing = client.deactivate();
      if (closing && typeof closing.catch === 'function') closing.catch(() => { });
    }
    this.conexion.set('DESCONECTADO');
  }

  /** Descarta todo el contenido associated a la cuenta anterior. */
  limpiarCache(): void {
    this.desconectar();
    this.mensajesPorCurso.clear();
    this.mensajes.set([]);
    this.cursoActual.set('');
    this.cursoId = '';
    this.error.set('');
  }

  private agregar(cursoId: string, mensaje: MensajeForo): void {
    if (!mensaje?.id) return;
    const actuales = this.mensajesPorCurso.get(cursoId) ?? [];
    const actualizados = this.ordenar([
      ...actuales.filter(m => m.id !== mensaje.id), mensaje
    ]);
    this.mensajesPorCurso.set(cursoId, actualizados);
    if (this.cursoActual() === cursoId) {
      this.mensajes.set(actualizados);
    }
  }

  private ordenar(mensajes: MensajeForo[]): MensajeForo[] {
    return [...mensajes].sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
  }

  private urlWebSocket(): string {
    const configured = environment.chatWsUrl;
    if (/^wss?:\/\//.test(configured)) return configured;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}${configured}`;
  }
}
