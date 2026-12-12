import { Coins } from '../models/coins.model';
import { OwnedCoin } from '../models/ownedCoin.model';
import { OwnedWallet } from '../models/ownedWallet.model';
import { Name } from '../name';
import { GameState } from './game-state';

export function gameFixture(): GameState {
  const coin = new Coins('BigCoin', 10);
  coin.last24HoursValue = Array(24).fill(10);
  coin.valueLast365Days = Array(365).fill(10);
  coin.valueAYear = Array(12).fill(10);
  return {
    uid: 'test', firstName: 'Test', lastName: 'Player', mode: 'Easy', cash: 70,
    time: {year: 2024, month: 2, day: 29, hour: 23, minute: 59, second: 59},
    coins: [coin], transactions: [],
    wallets: [
      new OwnedWallet(Name.ExchangeWallet, 1, [new OwnedCoin(coin.name, 2, 16, 10)], true, 30, 'exchange', 12),
      new OwnedWallet('Hard Zip Nano', 1, [new OwnedCoin(coin.name, 1, 10, 10)], true, 0, 'nano', 4)
    ]
  };
}
