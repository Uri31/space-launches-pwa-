import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LaunchesService } from '../../services/launches.service';
import { PushNotificationService } from '../../services/push-notification.service';
import { Launch } from '../../models/launch.model';

@Component({
  selector: 'app-launch-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  template: `
    <div class="detail-nav">
      <a routerLink="/" class="back-link">← Volver a lanzamientos</a>
    </div>

    @if (loading()) {
      <div class="state-card">
        <div class="spinner"></div>
        <p>Cargando información de la misión...</p>
      </div>
    } @else if (error()) {
      <div class="state-card error">
        <h3>Error al cargar el detalle</h3>
        <p>{{ error() }}</p>
        <button type="button" class="btn-primary" (click)="loadLaunch()">
          Reintentar
        </button>
      </div>
    } @else if (launch(); as item) {
      <article class="detail-card">
        <div class="detail-header">
          @if (item.links.patch.large || item.links.patch.small) {
            <img
              [src]="item.links.patch.large || item.links.patch.small"
              [alt]="item.name"
              class="patch-large"
            />
          } @else {
            <div class="patch-large placeholder">🚀</div>
          }

          <div>
            <span class="flight-num">Vuelo #{{ item.flight_number }}</span>
            <h1>{{ item.name }}</h1>
            <p class="date">{{ item.date_utc | date: 'fullDate' }} · {{ item.date_utc | date: 'HH:mm' }} UTC</p>

            <div class="badges">
              @if (item.upcoming) {
                <span class="badge upcoming">Lanzamiento Próximo</span>
              } @else if (item.success === true) {
                <span class="badge success">Misión Exitosa</span>
              } @else if (item.success === false) {
                <span class="badge failed">Misión Fallida</span>
              } @else {
                <span class="badge neutral">Estado Desconocido</span>
              }
            </div>
          </div>
        </div>

        <section class="detail-body">
          <h2>Detalles de la misión</h2>
          <p>{{ item.details || 'No hay una descripción oficial disponible para este lanzamiento.' }}</p>
        </section>

        <section class="detail-links">
          @if (item.links.webcast) {
            <a [href]="item.links.webcast" target="_blank" rel="noopener" class="btn-outline">
              ▶ Ver Transmisión
            </a>
          }
          @if (item.links.article) {
            <a [href]="item.links.article" target="_blank" rel="noopener" class="btn-outline">
              📰 Artículo Oficial
            </a>
          }
          @if (item.links.wikipedia) {
            <a [href]="item.links.wikipedia" target="_blank" rel="noopener" class="btn-outline">
              📚 Wikipedia
            </a>
          }
          <button type="button" class="btn-primary" (click)="sendMissionAlert(item)">
            🔔 Enviar Alerta Push
          </button>
        </section>

        @if (feedback()) {
          <p class="feedback">{{ feedback() }}</p>
        }
      </article>
    }
  `,
  styles: [`
    .detail-nav { margin-bottom: 1.25rem; }
    .back-link { color: #38bdf8; text-decoration: none; font-weight: 600; }
    .state-card {
      text-align: center; padding: 3rem 1.5rem; border-radius: 1rem;
      background: #1e293b; border: 1px solid #334155; color: #cbd5e1;
    }
    .spinner {
      width: 36px; height: 36px; margin: 0 auto 1rem;
      border: 3px solid #334155; border-top-color: #38bdf8;
      border-radius: 50%; animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .detail-card {
      background: #1e293b; border: 1px solid #334155;
      border-radius: 1rem; padding: 1.75rem;
    }
    .detail-header { display: flex; flex-wrap: wrap; gap: 1.5rem; align-items: center; }
    .patch-large {
      width: 110px; height: 110px; object-fit: contain;
      background: #0f172a; border-radius: 1rem; padding: 0.6rem;
    }
    .patch-large.placeholder { display: grid; place-items: center; font-size: 2.5rem; }
    .flight-num { color: #38bdf8; font-weight: 700; font-size: 0.85rem; }
    h1 { margin: 0.2rem 0; color: #f8fafc; font-size: 1.9rem; }
    .date { margin: 0 0 0.75rem; color: #94a3b8; }
    .badge { font-size: 0.8rem; font-weight: 700; padding: 0.3rem 0.75rem; border-radius: 999px; }
    .badge.upcoming { background: rgba(56, 189, 248, 0.15); color: #38bdf8; }
    .badge.success { background: rgba(16, 185, 129, 0.15); color: #34d399; }
    .badge.failed { background: rgba(239, 68, 68, 0.15); color: #f87171; }
    .badge.neutral { background: rgba(148, 163, 184, 0.15); color: #cbd5e1; }
    .detail-body { margin: 1.5rem 0; color: #cbd5e1; line-height: 1.6; }
    .detail-body h2 { color: #f8fafc; font-size: 1.15rem; margin-bottom: 0.5rem; }
    .detail-links { display: flex; flex-wrap: wrap; gap: 0.75rem; }
    .btn-primary, .btn-outline {
      padding: 0.6rem 1rem; border-radius: 0.6rem; font-weight: 600;
      text-decoration: none; cursor: pointer; font-size: 0.9rem;
    }
    .btn-primary { background: #0284c7; color: #fff; border: none; }
    .btn-outline { border: 1px solid #475569; color: #e2e8f0; background: transparent; }
    .feedback { margin-top: 1rem; color: #38bdf8; font-weight: 500; }
  `],
})
export class LaunchDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly launchesService = inject(LaunchesService);
  private readonly pushService = inject(PushNotificationService);

  readonly launch = signal<Launch | null>(null);
  readonly loading = signal<boolean>(true);
  readonly error = signal<string | null>(null);
  readonly feedback = signal<string | null>(null);

  private launchId = '';

  ngOnInit(): void {
    this.launchId = this.route.snapshot.paramMap.get('id') ?? '';
    this.loadLaunch();
  }

  loadLaunch(): void {
    if (!this.launchId) {
      this.error.set('Identificador de lanzamiento inválido.');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.launchesService.getLaunchById(this.launchId).subscribe({
      next: (data) => {
        this.launch.set(data);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  async sendMissionAlert(item: Launch): Promise<void> {
    this.feedback.set(null);
    try {
      const res = await this.pushService.sendNotification({
        title: `Seguimiento: ${item.name}`,
        body: `Alerta solicitada para el vuelo #${item.flight_number}.`,
        url: `/launch/${item.id}`,
      });
      this.feedback.set(`✅ ${res.message}`);
    } catch (err) {
      this.feedback.set(
        `⚠️ ${err instanceof Error ? err.message : 'Error enviando notificación'}`
      );
    }
  }
}
