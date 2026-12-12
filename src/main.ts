import 'bootstrap/js/src/offcanvas.js';
import 'bootstrap/js/src/modal.js';
import { provideZoneChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { environment } from './environments/environment';

bootstrapApplication(AppComponent, {
  providers: [provideZoneChangeDetection(), provideRouter(routes)]
}).then(() => {
  if (environment.production) {
    import('./app/firebase/analytics').then(m => m.enableAnalytics())
      .catch(error => console.warn('Analytics unavailable', error));
  }
}).catch(error => console.error(error));
