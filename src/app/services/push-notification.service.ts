import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { SwPush } from '@angular/service-worker';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { PushNotificationPayload, PushServerStatus } from '../models/launch.model';

@Injectable({
  providedIn: 'root',
})
export class PushNotificationService {
  private readonly swPush = inject(SwPush);
  private readonly http = inject(HttpClient);

  get isEnabled(): boolean {
    return this.swPush.isEnabled;
  }

  get subscription$() {
    return this.swPush.subscription;
  }

  get messages$() {
    return this.swPush.messages;
  }

  private get baseUrl(): string {
    return environment.pushServerUrl.replace(/\/$/, '');
  }

  async getServerStatus(): Promise<PushServerStatus> {
    return firstValueFrom(
      this.http.get<PushServerStatus>(`${this.baseUrl}/`)
    );
  }

  async subscribeToNotifications(): Promise<PushSubscription> {
    if (!this.swPush.isEnabled) {
      throw new Error(
        'El Service Worker no está activo. En desarrollo local, compila con "ng build" y sirve dist/ con http-server o npx serve.'
      );
    }

    const { publicKey } = await firstValueFrom(
      this.http.get<{ publicKey: string }>(
        `${this.baseUrl}/api/vapid-public-key`
      )
    );

    const subscription = await this.swPush.requestSubscription({
      serverPublicKey: publicKey,
    });

    await firstValueFrom(
      this.http.post(`${this.baseUrl}/api/subscribe`, subscription)
    );

    return subscription;
  }

  async unsubscribeFromNotifications(): Promise<void> {
    const currentSub = await firstValueFrom(this.swPush.subscription);
    if (currentSub) {
      await firstValueFrom(
        this.http.post(`${this.baseUrl}/api/unsubscribe`, {
          endpoint: currentSub.endpoint,
        })
      );
      await this.swPush.unsubscribe();
    }
  }

  async sendNotification(
    payload: PushNotificationPayload
  ): Promise<{ message: string; sent: number; failed: number }> {
    return firstValueFrom(
      this.http.post<{ message: string; sent: number; failed: number }>(
        `${this.baseUrl}/api/notify`,
        payload
      )
    );
  }
}
