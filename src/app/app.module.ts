import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { AboutComponent } from './about/about.component';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NavBarComponent } from './nav-bar/nav-bar.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AddFriendComponent } from './contact/add-friend/add-friend.component';
import { ContactComponent } from './contact/contact.component';
import { HomepageComponent } from './homepage/homepage.component';
import { SocialMediaLinkComponent } from './social-media-link/social-media-link.component';
import { ClipboardModule } from '@angular/cdk/clipboard';
import { AngularFireModule } from '@angular/fire/compat';
import { AngularFireDatabaseModule } from '@angular/fire/compat/database';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { environment } from 'src/environments/environment';
import { getAnalytics, provideAnalytics, ScreenTrackingService, UserTrackingService } from '@angular/fire/analytics';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { getDatabase, provideDatabase } from '@angular/fire/database';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';
import { getFunctions, provideFunctions } from '@angular/fire/functions';
import { getMessaging, provideMessaging } from '@angular/fire/messaging';
import { getPerformance, providePerformance } from '@angular/fire/performance';
import { getRemoteConfig, provideRemoteConfig } from '@angular/fire/remote-config';
import { getStorage, provideStorage } from '@angular/fire/storage';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { AuthGuard } from './auth-guard.service';
import { AuthService } from './auth.service';
import { CryptoTradingGameComponent } from './crypto-trading-game/crypto-trading-game.component';
import { HomeGameComponent } from './crypto-trading-game/home-game/home-game.component';
import { SignUpComponent } from './crypto-trading-game/sign-up/sign-up.component';
import { ErrorMessageModalComponent } from './error-message-modal/error-message-modal.component';
import { FriendsListComponent } from './friends-list/friends-list.component';
import { PageNotFoundComponent } from './page-not-found/page-not-found.component';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialogModule } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatToolbarModule } from '@angular/material/toolbar';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NgToastModule } from 'ng-angular-popup';
import { NgChartsModule } from 'ng2-charts';
import { AppsListComponent } from './apps-list/apps-list.component';
import { ChatbotComponent } from './chatbot/chatbot.component';
import { AddFundModalComponent } from './crypto-trading-game/add-fund-modal/add-fund-modal.component';
import { CoinGraphComponent } from './crypto-trading-game/coin-graph/coin-graph.component';
import { CoinSearchPipe } from './crypto-trading-game/coin-search.pipe';
import { GameModeComponent } from './crypto-trading-game/game-mode/game-mode.component';
import { GameNavbarComponent } from './crypto-trading-game/game-navbar/game-navbar.component';
import { ExchangeWalletComponent } from './crypto-trading-game/home-game/exchange-wallet/exchange-wallet.component';
import { GameSettingComponent } from './crypto-trading-game/home-game/game-setting/game-setting.component';
import { StoreComponent } from './crypto-trading-game/home-game/store/store.component';
import { ReviewOrderModalComponent } from './crypto-trading-game/home-game/trade-coin-modal/review-order-modal/review-order-modal.component';
import { BuyCoinModalComponent } from './crypto-trading-game/home-game/trade-coin-modal/trade-coin-modal.component';
import { WalletComponent } from './crypto-trading-game/home-game/wallet/wallet.component';
import { PriceComponent } from './crypto-trading-game/price/price.component';
import { LoadingScreenComponent } from './loading-screen/loading-screen.component';
import { MulticolorAnimationBackgroundComponent } from './multicolor-animation-background/multicolor-animation-background.component';

        

@NgModule({
  declarations: [
    AppComponent,
    NavBarComponent,
    AboutComponent,
    ContactComponent,
    HomepageComponent,
    SocialMediaLinkComponent,
    AddFriendComponent,
    FriendsListComponent,
    PageNotFoundComponent,
    CryptoTradingGameComponent,
    SignUpComponent,
    ErrorMessageModalComponent,
    HomeGameComponent,
    CoinGraphComponent,
    CoinSearchPipe,
    GameNavbarComponent,
    GameModeComponent,
    WalletComponent,
    StoreComponent,
    BuyCoinModalComponent,
    ReviewOrderModalComponent,
    PriceComponent,
    ExchangeWalletComponent,
    LoadingScreenComponent,
    AddFundModalComponent,
    GameSettingComponent,
    ChatbotComponent,
    MulticolorAnimationBackgroundComponent,
    AppsListComponent
  ],
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    ScrollingModule,
    MatToolbarModule,
    MatListModule,
    MatDividerModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatCardModule,
    NgChartsModule,
    MatButtonToggleModule,
    MatDialogModule,
    MatSelectModule,
    ClipboardModule,
    NgToastModule,
    MatTooltipModule
  ],
  exports: [AppComponent]
})
export class AppViewsModule {}

@NgModule({
  imports: [
    BrowserModule,
    AppRoutingModule,
    AppViewsModule,
    AngularFireModule.initializeApp(environment.firebase),
   AngularFireDatabaseModule,
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideAnalytics(() => getAnalytics()),
    provideAuth(() => getAuth()),
    provideDatabase(() => getDatabase()),
    provideFirestore(() => getFirestore()),
    provideFunctions(() => getFunctions()),
    provideMessaging(() => getMessaging()),
    providePerformance(() => getPerformance()),
    provideRemoteConfig(() => getRemoteConfig()),
    provideStorage(() => getStorage()),
    BrowserAnimationsModule,
  ],
  providers: [
    ScreenTrackingService,
    UserTrackingService, 
    AuthService,
    AuthGuard
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
