import 'bootstrap/js/src/collapse.js';
import 'bootstrap/js/src/dropdown.js';
import { LoadingScreenComponent } from 'src/app/loading-screen/loading-screen.component';
import { MulticolorAnimationBackgroundComponent } from 'src/app/multicolor-animation-background/multicolor-animation-background.component';
import { CoinGraphComponent } from 'src/app/crypto-trading-game/coin-graph/coin-graph.component';
import { GameNavbarComponent } from 'src/app/crypto-trading-game/game-navbar/game-navbar.component';
import { ExchangeWalletComponent } from 'src/app/crypto-trading-game/home-game/exchange-wallet/exchange-wallet.component';
import { WalletComponent } from 'src/app/crypto-trading-game/home-game/wallet/wallet.component';
import { StoreComponent } from 'src/app/crypto-trading-game/home-game/store/store.component';
import { BuyCoinModalComponent } from 'src/app/crypto-trading-game/home-game/trade-coin-modal/trade-coin-modal.component';
import { GameSettingComponent } from 'src/app/crypto-trading-game/home-game/game-setting/game-setting.component';
import { CommonModule } from '@angular/common';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ToastService } from 'src/app/toast.service';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../auth.service';
import { InfoText } from '../../info-text';
import { Period } from '../chart-series';
import { GameStore } from '../game-store.service';
import { Speed } from '../simulation.service';

@Component({
  standalone: true,
  imports: [
    LoadingScreenComponent,
    MulticolorAnimationBackgroundComponent,
    CoinGraphComponent,
    GameNavbarComponent,
    ExchangeWalletComponent,
    WalletComponent,
    StoreComponent,
    BuyCoinModalComponent,
    GameSettingComponent,
    CommonModule,
    ScrollingModule,
    MatButtonToggleModule,
    MatTooltipModule
  ],
  selector: 'app-home-game',
  templateUrl: './home-game.component.html',
  styleUrls: ['./home-game.component.css'],
  providers: [GameStore]
})
export class HomeGameComponent implements OnInit, OnDestroy {
  readonly infoText = new InfoText();
  balanceIndex = 0;
  isLoading = true;
  private destroyed = false;

  constructor(readonly store: GameStore, private auth: AuthService,
              private router: Router, private toast: ToastService) {}

  async ngOnInit() {
    try {
      const user = await firstValueFrom(this.auth.user$);
      if (this.destroyed) return;
      const destination = user ? await this.store.load(user) : '';
      if (!this.destroyed && destination !== null) {
        await this.router.navigateByUrl(destination ? '/game/' + destination : '/game');
      }
    } catch (error) {
      if (this.destroyed) return;
      this.toast.error({detail: 'Could not load game', summary: String(error)});
      await this.router.navigateByUrl('/appsList');
    } finally {
      this.isLoading = false;
    }
  }

  ngOnDestroy() {
    this.destroyed = true;
  }

  async startTime(speed: Speed, period: Period) {
    if (this.isLoading) return;
    if (speed === 'fastest' && period === 'DAY_CHART') {
      this.toast.error({detail: 'Choose a longer chart period before using the fastest speed.'});
      return;
    }
    if (this.store.speed) await this.pauseTime();
    if (!this.destroyed) this.store.play(speed);
  }

  async pauseTime() {
    if (this.isLoading) return;
    this.isLoading = true;
    try {
      await this.store.pause();
      this.toast.success({detail: 'Saved game', duration: 2000});
    } catch (error) {
      this.toast.error({detail: 'Game save failed', summary: String(error)});
    } finally {
      this.isLoading = false;
    }
  }
}
