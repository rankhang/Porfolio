import { Routes } from '@angular/router';
import { AboutComponent } from './about/about.component';
import { AppsListComponent } from './apps-list/apps-list.component';
import { ContactComponent } from './contact/contact.component';
import { HomepageComponent } from './homepage/homepage.component';
import { PageNotFoundComponent } from './page-not-found/page-not-found.component';

export const routes: Routes = [
  {path: '', component: AboutComponent},
  {path: 'home', component: HomepageComponent},
  {path: 'about', component: AboutComponent},
  {path: 'contact', component: ContactComponent},
  {path: 'friends-list', loadComponent: () =>
    import('./friends-list/friends-list.component').then(m => m.FriendsListComponent)},
  {path: 'game', loadChildren: () =>
    import('./crypto-trading-game/game.routes').then(m => m.gameRoutes)},
  {path: 'appsList', component: AppsListComponent},
  {path: '**', component: PageNotFoundComponent}
];
