import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LaunchesService } from '../../services/launches.service';
import { PushNotificationService } from '../../services/push-notification.service';
import { Launch, LaunchFilter } from '../../models/launch.model';

@Component({
  selector: 'app-launches-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, DatePipe],
  templateUrl: './launches-list.component.html',
  styleUrl: './launches-list.component.css',
})
export class LaunchesListComponent implements OnInit {
  private readonly launchesService = inject(LaunchesService);
  private readonly pushService = inject(PushNotificationService);

  readonly launches = signal<Launch[]>([]);
  readonly loading = signal<boolean>(true);
  readonly error = signal<string | null>(null);
  readonly searchTerm = signal<string>('');
  readonly activeFilter = signal<LaunchFilter>('all');
  readonly notifyFeedback = signal<string | null>(null);
  readonly isOnline = signal<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  readonly filteredLaunches = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const filter = this.activeFilter();

    return this.launches()
      .filter((launch) => {
        if (filter === 'upcoming') return launch.upcoming;
        if (filter === 'success') return !launch.upcoming && launch.success === true;
        if (filter === 'failed') return !launch.upcoming && launch.success === false;
        return true;
      })
      .filter((launch) => {
        if (!term) return true;
        return (
          launch.name.toLowerCase().includes(term) ||
          String(launch.flight_number).includes(term) ||
          (launch.details?.toLowerCase().includes(term) ?? false)
        );
      })
      .slice(0, 30);
  });

  ngOnInit(): void {
    this.loadLaunches();

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.isOnline.set(true));
      window.addEventListener('offline', () => this.isOnline.set(false));
    }
  }

  loadLaunches(): void {
    this.loading.set(true);
    this.error.set(null);

    this.launchesService.getLaunches().subscribe({
      next: (data) => {
        this.launches.set(data);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message);
        this.loading.set(false);
      },
    });
  }

  setFilter(filter: LaunchFilter): void {
    this.activeFilter.set(filter);
  }

  async notifyLaunch(launch: Launch): Promise<void> {
    this.notifyFeedback.set(null);
    try {
      const res = await this.pushService.sendNotification({
        title: `Misión #${launch.flight_number}: ${launch.name}`,
        body: launch.upcoming
          ? 'Lanzamiento próximo programado. ¡Mantente atento!'
          : launch.success
            ? 'Misión completada con éxito.'
            : 'Misión finalizada con incidencias.',
        url: `/launch/${launch.id}`,
        tag: `launch-${launch.id}`,
      });
      this.notifyFeedback.set(`✅ ${res.message}`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Activa las notificaciones y asegúrate de que el servidor Push esté corriendo.';
      this.notifyFeedback.set(`⚠️ ${msg}`);
    }
  }
}
