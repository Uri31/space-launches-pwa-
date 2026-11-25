import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PushNotificationService } from '../../services/push-notification.service';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="page-header">
      <span class="eyebrow">Web Push + VAPID + SwPush</span>
      <h1>Centro de Notificaciones Push</h1>
      <p class="subtitle">
        Suscríbete desde este dispositivo y dispara alertas personalizadas desde el servidor Push.
      </p>
    </section>

    <div class="grid">
      <article class="card">
        <h2>Estado del Servicio</h2>
        <ul class="status-list">
          <li>
            <span>Service Worker (SwPush):</span>
            <strong [class.ok]="swEnabled" [class.warn]="!swEnabled">
              {{ swEnabled ? 'Activo' : 'Inactivo (requiere build de producción)' }}
            </strong>
          </li>
          <li>
            <span>Suscripción del navegador:</span>
            <strong [class.ok]="isSubscribed()" [class.warn]="!isSubscribed()">
              {{ isSubscribed() ? 'Suscrito' : 'No suscrito' }}
            </strong>
          </li>
          <li>
            <span>Servidor Push:</span>
            <strong [class.ok]="serverOnline()" [class.warn]="!serverOnline()">
              {{ serverOnline() ? 'En línea (' + serverSubscribers() + ' suscriptores)' : 'Sin conexión' }}
            </strong>
          </li>
        </ul>

        <div class="actions">
          @if (!isSubscribed()) {
            <button
              type="button"
              class="btn-primary"
              [disabled]="busy()"
              (click)="subscribe()"
            >
              🔔 Activar Notificaciones Push
            </button>
          } @else {
            <button
              type="button"
              class="btn-danger"
              [disabled]="busy()"
              (click)="unsubscribe()"
            >
              🔕 Desactivar Suscripción
            </button>
          }
          <button type="button" class="btn-outline" (click)="checkServer()">
            ↻ Verificar Servidor
          </button>
        </div>

        @if (statusMessage()) {
          <p class="feedback">{{ statusMessage() }}</p>
        }
      </article>

      <article class="card">
        <h2>Disparar Alerta Personalizada</h2>
        <form (ngSubmit)="sendCustomPush()" class="push-form">
          <label>
            Título de la notificación
            <input
              type="text"
              name="title"
              [(ngModel)]="customTitle"
              required
            />
          </label>

          <label>
            Mensaje
            <textarea
              name="body"
              rows="3"
              [(ngModel)]="customBody"
              required
            ></textarea>
          </label>

          <button type="submit" class="btn-primary" [disabled]="busy()">
            🚀 Enviar Notificación Push
          </button>
        </form>

        @if (sendMessage()) {
          <p class="feedback">{{ sendMessage() }}</p>
        }
      </article>
    </div>

    @if (receivedMessages().length > 0) {
      <article class="card messages-card">
        <h2>Mensajes recibidos en primer plano</h2>
        <ul>
          @for (msg of receivedMessages(); track $index) {
            <li>
              <pre>{{ msg | json }}</pre>
            </li>
          }
        </ul>
      </article>
    }
  `,
  styles: [`
    .page-header { margin-bottom: 1.5rem; }
    .eyebrow {
      display: inline-block; font-size: 0.75rem; text-transform: uppercase;
      letter-spacing: 0.08em; color: #38bdf8; font-weight: 700;
    }
    h1 { margin: 0.2rem 0; color: #f8fafc; font-size: 1.85rem; }
    .subtitle { margin: 0; color: #94a3b8; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1.25rem;
    }
    .card {
      background: #1e293b; border: 1px solid #334155;
      border-radius: 1rem; padding: 1.5rem;
    }
    .card h2 { margin-top: 0; color: #f8fafc; font-size: 1.2rem; }
    .status-list { list-style: none; padding: 0; margin: 0 0 1.25rem; display: grid; gap: 0.75rem; }
    .status-list li {
      display: flex; justify-content: space-between; gap: 0.5rem;
      padding-bottom: 0.5rem; border-bottom: 1px solid #334155; color: #cbd5e1;
    }
    .ok { color: #34d399; }
    .warn { color: #fbbf24; }
    .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
    .push-form { display: grid; gap: 1rem; }
    .push-form label { display: grid; gap: 0.4rem; color: #cbd5e1; font-size: 0.9rem; }
    .push-form input, .push-form textarea {
      padding: 0.65rem 0.85rem; border-radius: 0.6rem;
      border: 1px solid #334155; background: #0f172a; color: #f8fafc;
      font-family: inherit;
    }
    .btn-primary, .btn-danger, .btn-outline {
      padding: 0.65rem 1rem; border-radius: 0.6rem; font-weight: 600;
      cursor: pointer; border: none;
    }
    .btn-primary { background: #0284c7; color: #fff; }
    .btn-danger { background: #dc2626; color: #fff; }
    .btn-outline { background: transparent; border: 1px solid #475569; color: #e2e8f0; }
    .feedback { margin-top: 1rem; color: #38bdf8; font-size: 0.9rem; }
    .messages-card { margin-top: 1.25rem; }
    pre { background: #0f172a; padding: 0.75rem; border-radius: 0.5rem; overflow-x: auto; color: #e2e8f0; }
  `],
})
export class NotificationsComponent implements OnInit {
  private readonly pushService = inject(PushNotificationService);

  readonly swEnabled = this.pushService.isEnabled;
  readonly isSubscribed = signal<boolean>(false);
  readonly serverOnline = signal<boolean>(false);
  readonly serverSubscribers = signal<number>(0);
  readonly busy = signal<boolean>(false);
  readonly statusMessage = signal<string | null>(null);
  readonly sendMessage = signal<string | null>(null);
  readonly receivedMessages = signal<unknown[]>([]);

  customTitle = 'Alerta de Lanzamiento 🚀';
  customBody = 'El cohete Falcon 9 está en ventana de lanzamiento T-10 minutos.';

  ngOnInit(): void {
    this.pushService.subscription$.subscribe((sub) => {
      this.isSubscribed.set(!!sub);
    });

    this.pushService.messages$.subscribe((msg) => {
      this.receivedMessages.update((prev) => [msg, ...prev]);
    });

    this.checkServer();
  }

  async checkServer(): Promise<void> {
    try {
      const status = await this.pushService.getServerStatus();
      this.serverOnline.set(status.status === 'online');
      this.serverSubscribers.set(status.subscribers);
    } catch {
      this.serverOnline.set(false);
    }
  }

  async subscribe(): Promise<void> {
    this.busy.set(true);
    this.statusMessage.set(null);
    try {
      await this.pushService.subscribeToNotifications();
      this.statusMessage.set('✅ Dispositivo suscrito correctamente a notificaciones push.');
      await this.checkServer();
    } catch (err) {
      this.statusMessage.set(
        `⚠️ ${err instanceof Error ? err.message : 'No se pudo completar la suscripción.'}`
      );
    } finally {
      this.busy.set(false);
    }
  }

  async unsubscribe(): Promise<void> {
    this.busy.set(true);
    this.statusMessage.set(null);
    try {
      await this.pushService.unsubscribeFromNotifications();
      this.statusMessage.set('Suscripción eliminada correctamente.');
      await this.checkServer();
    } catch (err) {
      this.statusMessage.set(
        `⚠️ ${err instanceof Error ? err.message : 'No se pudo cancelar la suscripción.'}`
      );
    } finally {
      this.busy.set(false);
    }
  }

  async sendCustomPush(): Promise<void> {
    this.busy.set(true);
    this.sendMessage.set(null);
    try {
      const res = await this.pushService.sendNotification({
        title: this.customTitle,
        body: this.customBody,
        url: '/',
      });
      this.sendMessage.set(`✅ ${res.message}`);
    } catch (err) {
      this.sendMessage.set(
        `⚠️ ${err instanceof Error ? err.message : 'Error al enviar la notificación.'}`
      );
    } finally {
      this.busy.set(false);
    }
  }
}
