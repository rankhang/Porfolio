import { toSignal } from '@angular/core/rxjs-interop';
import { Injectable, OnDestroy } from '@angular/core';
import { User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { BehaviorSubject, Subscription } from 'rxjs';
import { DateStringGenerator } from '../date.service';
import { initializeFirebase } from '../firebase/initialize-firebase';
import { Coins } from '../models/coins.model';
import { OwnedWallet } from '../models/ownedWallet.model';
import { Order, TradingService } from '../trading.service';
import { chartSeries, Period } from './chart-series';
import { GameRepository } from './game-repository.service';
import { exchangeWallet, GameState, portfolio } from './game-state';
import { SimulationService, Speed } from './simulation.service';

interface GameView {
  game: GameState;
  user: User;
  selected: Coins;
  period: Period;
  series: ReturnType<typeof chartSeries>;
  totals: ReturnType<typeof portfolio>;
  date: string;
}

function displayDate({time}: GameState) {
  return DateStringGenerator.getDateString(time.day, time.month, time.year, time.hour, time.minute, time.second);
}

// One instance per game route. Child dialogs share the same session and clock.
@Injectable()
export class GameStore implements OnDestroy {
  readonly app = initializeFirebase.initialize();
  readonly db = getFirestore(this.app);
  private readonly view = new BehaviorSubject<GameView | null>(null);
  readonly view$ = this.view.asObservable();
  readonly state = toSignal(this.view$, {requireSync: true});
  private timer?: Subscription;
  speed: Speed | null = null;

  constructor(private repository: GameRepository, private simulation: SimulationService,
              private trading: TradingService) {}

  async load(user: User) {
    const game = await this.repository.load(this.db, user.uid);
    if (typeof game === 'string') return game;
    const selected = game.coins[0];
    const period = 'WEEK_CHART';
    this.view.next({game, user, selected, period, series: chartSeries(selected, game.time, period),
      totals: portfolio(game), date: displayDate(game)});
    return null;
  }

  private get current() {
    const view = this.view.value;
    if (!view) throw new Error('Game is not loaded');
    return view;
  }

  select(selected: Coins, period = this.current.period) {
    const view = this.current;
    this.view.next({...view, selected, period, series: chartSeries(selected, view.game.time, period)});
  }

  play(speed: Speed) {
    this.stop();
    this.speed = speed;
    this.timer = this.simulation.ticks(speed).subscribe(() => {
      const view = this.current;
      const {game, selected, period} = view;
      const changed = this.simulation.advance(game, speed);
      this.view.next({...view, date: displayDate(game),
        series: changed ? chartSeries(selected, game.time, period) : view.series,
        totals: changed ? portfolio(game) : view.totals});
    });
  }

  private stop() {
    this.timer?.unsubscribe();
    this.speed = null;
  }

  pause() {
    this.stop();
    return this.repository.save(this.db, this.current.game);
  }

  ngOnDestroy() {
    this.stop();
    this.view.complete();
  }

  // Publish only after the transaction commits. Keep wallet identities stable for open dialogs.
  private refresh() {
    const view = this.current;
    this.view.next({...view, totals: portfolio(view.game)});
  }

  async execute(order: Omit<Order, 'day' | 'month' | 'year'>, source: OwnedWallet) {
    const {game} = this.current;
    const {day, month, year} = game.time;
    const record = await this.trading.execute(this.db, game.uid, exchangeWallet(game), source,
      {...order, day, month, year});
    game.transactions = [...game.transactions, record];
    this.refresh();
  }

  async transfer(source: OwnedWallet, address: string, coin: string, amount: number) {
    const {game} = this.current;
    const target = game.wallets.find(wallet => wallet.addressId === address);
    if (!target?.isPurchased) throw new Error('Invalid destination');
    await this.trading.transfer(this.db, game.uid, source, target, coin, amount);
    this.refresh();
  }

  async moveCash(amount: number, deposit: boolean) {
    const {game} = this.current;
    if (amount <= 0) throw new Error('Invalid transfer');
    const result = await this.repository.moveCash(this.db, game.uid, deposit ? amount : -amount);
    game.cash = result.cash;
    exchangeWallet(game).balance = result.balance;
    this.refresh();
  }

  async purchase(name: string) {
    const {game} = this.current;
    const wallet = game.wallets.find(item => item.walletName === name);
    if (!wallet) throw new Error('Invalid wallet');
    game.cash = await this.repository.purchase(this.db, game.uid, name);
    wallet.isPurchased = true;
    this.refresh();
  }
}
