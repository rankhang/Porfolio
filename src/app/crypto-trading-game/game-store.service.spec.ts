import { TestBed } from '@angular/core/testing';
import { User } from 'firebase/auth';
import { firstValueFrom } from 'rxjs';
import { TransactionModel } from '../models/transaction.model';
import { configureViews } from '../testing/configure-views';
import { TradingService } from '../trading.service';
import { CoinSearchPipe } from './coin-search.pipe';
import { gameFixture } from './game-fixture.spec-helper';
import { GameRepository } from './game-repository.service';
import { GameStore } from './game-store.service';

describe('GameStore', () => {
  let store: GameStore;
  let repository: GameRepository;
  const snapshot = () => firstValueFrom(store.view$);

  beforeEach(async () => {
    await configureViews();
    store = TestBed.inject(GameStore);
    repository = TestBed.inject(GameRepository);
    spyOn(repository, 'load').and.resolveTo(gameFixture());
    await store.load({uid: 'test'} as User);
  });

  it('publishes the committed balances without changing combined cash', async () => {
    spyOn(repository, 'moveCash').and.resolveTo({cash: 45, balance: 55});
    await store.moveCash(25, true);
    expect((await snapshot())!.totals.balances.map(item => item.amount)).toEqual([45, 55, 100]);
  });

  it('does not publish a rejected transfer', async () => {
    const before = await snapshot();
    spyOn(repository, 'moveCash').and.rejectWith(new Error('offline'));
    await expectAsync(store.moveCash(10, true)).toBeRejected();
    expect(await snapshot()).toBe(before);
    expect(before!.game.cash).toBe(70);
  });

  it('uses the simulation date and appends a trade without replacing the selected period', async () => {
    const {game} = (await snapshot())!;
    const record = new TransactionModel(10, 29, 2, 2024, 'BigCoin', 1, 'buy', 10, 1, 'green');
    const execute = spyOn(TestBed.inject(TradingService), 'execute').and.resolveTo(record);
    store.select(game.coins[0], 'DAY_CHART');
    await store.execute({coin: 'BigCoin', price: 10, side: 'buy', quantity: 1, spend: null}, game.wallets[0]);
    expect(execute.calls.mostRecent().args[4]).toEqual(jasmine.objectContaining({year: 2024, month: 2, day: 29}));
    expect(game.transactions).toEqual([record]);
    expect((await snapshot())!.series.values.length).toBe(24);
  });

  it('searches coin names independently of price history', () => {
    const {coins} = gameFixture();
    const pipe = new CoinSearchPipe();
    expect(pipe.transform(coins, ' bigCO ')).toEqual(coins);
    expect(pipe.transform(coins, '10')).toEqual([]);
  });
});
