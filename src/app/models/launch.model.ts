export interface LaunchPatch {
  small: string | null;
  large: string | null;
}

export interface LaunchLinks {
  patch: LaunchPatch;
  webcast: string | null;
  wikipedia: string | null;
  article: string | null;
}

export interface Launch {
  id: string;
  flight_number: number;
  name: string;
  date_utc: string;
  date_unix: number;
  upcoming: boolean;
  success: boolean | null;
  details: string | null;
  rocket: string;
  launchpad: string;
  links: LaunchLinks;
}

export type LaunchFilter = 'all' | 'upcoming' | 'success' | 'failed';

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

export interface PushServerStatus {
  service: string;
  status: string;
  subscribers: number;
  publicKey: string;
}
