import { Routes } from '@angular/router';
import { AuthGuard } from '../auth-guard.service';

export const gameRoutes: Routes = [
  {path: '', pathMatch: 'full', loadComponent: () =>
    import('./crypto-trading-game.component').then(m => m.CryptoTradingGameComponent)},
  {path: 'sign-up', loadComponent: () =>
    import('./sign-up/sign-up.component').then(m => m.SignUpComponent)},
  {path: 'home', canActivate: [AuthGuard], loadComponent: () =>
    import('./home-game/home-game.component').then(m => m.HomeGameComponent)},
  {path: 'game-mode', canActivate: [AuthGuard], loadComponent: () =>
    import('./game-mode/game-mode.component').then(m => m.GameModeComponent)}
];
