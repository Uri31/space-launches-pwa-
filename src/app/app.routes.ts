import { Routes } from '@angular/router';
import { LaunchesListComponent } from './pages/launches-list/launches-list.component';
import { LaunchDetailComponent } from './pages/launch-detail/launch-detail.component';
import { NotificationsComponent } from './pages/notifications/notifications.component';

export const routes: Routes = [
  { path: '', component: LaunchesListComponent },
  { path: 'launch/:id', component: LaunchDetailComponent },
  { path: 'notifications', component: NotificationsComponent },
  { path: '**', redirectTo: '' },
];
