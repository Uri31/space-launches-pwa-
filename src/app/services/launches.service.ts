import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { Launch } from '../models/launch.model';
import { environment } from '../../environments/environment';

const MOCK_LAUNCHES: Launch[] = [
  {
    id: 'mock-1', flight_number: 240, name: 'Starlink 6-67',
    date_utc: '2026-11-20T18:00:00.000Z', date_unix: 1763625600,
    upcoming: false, success: true,
    details: 'Lanzamiento exitoso de 23 satélites Starlink a órbita polar. El cohete Falcon 9 aterrizó en el droneship Of Course I Still Love You en el Atlántico.',
    rocket: 'falcon9', launchpad: 'ksc-lc-39a',
    links: { patch: { small: null, large: null }, webcast: 'https://youtu.be', wikipedia: null, article: null }
  },
  {
    id: 'mock-2', flight_number: 241, name: 'GPS III SV08',
    date_utc: '2026-12-05T14:30:00.000Z', date_unix: 1764936600,
    upcoming: true, success: null,
    details: 'Lanzamiento del satélite GPS III Space Vehicle 08 para la Fuerza Espacial de Estados Unidos. Mejora la precisión de navegación para usuarios civiles y militares.',
    rocket: 'falcon9', launchpad: 'ccafs-slc-40',
    links: { patch: { small: null, large: null }, webcast: null, wikipedia: null, article: null }
  },
  {
    id: 'mock-3', flight_number: 239, name: 'Crew Dragon — Freedom 2',
    date_utc: '2026-10-15T09:00:00.000Z', date_unix: 1760562000,
    upcoming: false, success: true,
    details: 'Misión Crew-10 llevando 4 astronautas a la Estación Espacial Internacional. Misión de rotación de tripulación que duró 180 días en la ISS.',
    rocket: 'falcon9', launchpad: 'ksc-lc-39a',
    links: { patch: { small: null, large: null }, webcast: 'https://youtu.be', wikipedia: 'https://en.wikipedia.org', article: null }
  },
  {
    id: 'mock-4', flight_number: 238, name: 'Transporter-13',
    date_utc: '2026-09-28T11:00:00.000Z', date_unix: 1759057200,
    upcoming: false, success: true,
    details: 'Misión rideshare de Transporter con más de 100 satélites pequeños comerciales hacia órbita solar síncrona. Primer lanzamiento con booster reutilizado 20 veces.',
    rocket: 'falcon9', launchpad: 'vandy-slc-4e',
    links: { patch: { small: null, large: null }, webcast: null, wikipedia: null, article: null }
  },
  {
    id: 'mock-5', flight_number: 237, name: 'Starship IFT-8',
    date_utc: '2026-08-10T20:00:00.000Z', date_unix: 1754949600,
    upcoming: false, success: true,
    details: 'Octava prueba de vuelo integrado de Starship. El Super Heavy Booster fue capturado por los brazos Mechazilla. Ship completó vuelo orbital y aterrizó en el Océano Índico.',
    rocket: 'starship', launchpad: 'stc-mc',
    links: { patch: { small: null, large: null }, webcast: 'https://youtu.be', wikipedia: null, article: null }
  },
  {
    id: 'mock-6', flight_number: 236, name: 'NROL-186',
    date_utc: '2026-07-04T05:30:00.000Z', date_unix: 1751611800,
    upcoming: false, success: false,
    details: 'Misión de reconocimiento para la Oficina Nacional de Reconocimiento. El segundo stage no logró alcanzar la órbita designada debido a una anomalía en el motor Merlin Vac.',
    rocket: 'falcon9', launchpad: 'vandy-slc-4e',
    links: { patch: { small: null, large: null }, webcast: null, wikipedia: null, article: null }
  },
  {
    id: 'mock-7', flight_number: 242, name: 'O3b mPOWER 9-10',
    date_utc: '2026-12-18T22:00:00.000Z', date_unix: 1766102400,
    upcoming: true, success: null,
    details: 'Dos satélites de comunicaciones de alta velocidad para SES. La constelación O3b mPOWER ofrece conectividad de banda ancha a zonas remotas del planeta.',
    rocket: 'falcon9', launchpad: 'ccafs-slc-40',
    links: { patch: { small: null, large: null }, webcast: null, wikipedia: null, article: null }
  },
  {
    id: 'mock-8', flight_number: 235, name: 'Starlink 6-61',
    date_utc: '2026-06-15T03:00:00.000Z', date_unix: 1749956400,
    upcoming: false, success: true,
    details: 'Lanzamiento de satélites Starlink V2 Mini a órbita baja terrestre. El booster fue recuperado exitosamente en el droneship A Shortfall of Gravitas.',
    rocket: 'falcon9', launchpad: 'ksc-lc-39a',
    links: { patch: { small: null, large: null }, webcast: null, wikipedia: null, article: null }
  },
];

@Injectable({
  providedIn: 'root',
})
export class LaunchesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.launchesApiUrl;

  getLaunches(): Observable<Launch[]> {
    return this.http.get<Launch[]>(this.apiUrl).pipe(
      map((launches) =>
        [...launches].sort((a, b) => b.date_unix - a.date_unix)
      ),
      catchError(() => {
        console.warn('API no disponible. Usando datos de demostración.');
        return of(MOCK_LAUNCHES);
      })
    );
  }

  getLaunchById(id: string): Observable<Launch> {
    // Buscar primero en mock data (para IDs mock-X)
    const mockItem = MOCK_LAUNCHES.find((l) => l.id === id);
    if (mockItem) return of(mockItem);

    return this.http
      .get<Launch>(`${this.apiUrl}/${encodeURIComponent(id)}`)
      .pipe(
        catchError(() => {
          const fallback = MOCK_LAUNCHES[0];
          return of({ ...fallback, id });
        })
      );
  }
}
