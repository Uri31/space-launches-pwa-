import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { Launch } from '../models/launch.model';
import { environment } from '../../environments/environment';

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
      catchError(this.handleError)
    );
  }

  getLaunchById(id: string): Observable<Launch> {
    return this.http
      .get<Launch>(`${this.apiUrl}/${encodeURIComponent(id)}`)
      .pipe(catchError(this.handleError));
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let message = 'No se pudo conectar con la API de lanzamientos.';
    if (error.status === 0) {
      message =
        'Sin conexión a internet o servidor inaccesible. Si ya visitaste la app antes, se mostrarán los datos en caché cuando estén disponibles.';
    } else if (error.status >= 400) {
      message = `Error de la API (${error.status}): ${error.statusText || 'Solicitud fallida'}`;
    }
    return throwError(() => new Error(message));
  }
}
