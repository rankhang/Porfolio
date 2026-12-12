import { Injectable } from '@angular/core';
import { collection, doc, Firestore, getDoc, getDocs, runTransaction, writeBatch } from 'firebase/firestore';
import { CoinService } from '../coin.service';
import { Coins } from '../models/coins.model';
import { OwnedCoin } from '../models/ownedCoin.model';
import { OwnedWallet } from '../models/ownedWallet.model';
import { TransactionModel } from '../models/transaction.model';
import { Name } from '../name';
import { WalletService } from '../wallet.service';
import { GameState, portfolio } from './game-state';

@Injectable({providedIn: 'root'})
export class GameRepository {
  async load(db: Firestore, uid: string): Promise<GameState | 'sign-up' | 'game-mode'> {
    const user = doc(db, 'User', uid);
    const profile = await getDoc(user);
    if (!profile.exists()) return 'sign-up';
    if (!profile.get('mode')) return 'game-mode';

    const [market, wallets, history] = await Promise.all([
      getDocs(collection(user, 'Coins')), getDocs(collection(user, 'Wallets')),
      getDocs(collection(user, 'Transactions'))
    ]);
    const coins = CoinService.coinName.map(name => {
      const data = market.docs.find(entry => entry.id === name);
      if (!data) throw new Error('Missing market data for ' + name);
      const coin = new Coins(name, data.get('initialPrice'));
      coin.last24HoursValue = data.get('last24HoursValue');
      // Legacy saves used index 364 as the latest closing price, even in longer arrays.
      coin.valueLast365Days = data.get('valueLast365Days').slice(0, 365);
      coin.valueAYear = data.get('valueAYear');
      return coin;
    });
    const owned = await Promise.all(WalletService.walletName.map(async name => {
      const state = wallets.docs.find(entry => entry.id === name);
      if (!state) throw new Error('Missing wallet ' + name);
      const assets = await getDocs(collection(state.ref, 'CoinsContain'));
      const positions = assets.docs.map(asset => new OwnedCoin(asset.id, asset.get('amount'),
        asset.get('totalInvestment'), asset.get('currentPrice')));
      return new OwnedWallet(name, positions.length, positions, state.get('isPurchased'),
        state.get('balance'), state.get('addressId'), state.get('maxCap'));
    }));
    const transactions = history.docs.map(data => new TransactionModel(
      data.get('orderTotal'), data.get('day'), data.get('month'), data.get('year'),
      data.get('coinName'), data.get('transactionAmount'), data.get('transactionType'),
      data.get('coinPrice'), data.get('transactionNumber'), data.get('transactionColorControl')
    ));
    return {
      uid, coins, wallets: owned, transactions, cash: profile.get('accountBalance'),
      firstName: profile.get('fname'), lastName: profile.get('lname'), mode: profile.get('mode'),
      time: {
        year: profile.get('gameYear'), month: profile.get('gameMonth'), day: profile.get('gameDay'),
        hour: profile.get('gameHour'), minute: profile.get('gameMinute'), second: profile.get('gameSecond')
      }
    };
  }

  save(db: Firestore, game: GameState) {
    const batch = writeBatch(db);
    const user = doc(db, 'User', game.uid);
    const time = game.time;
    batch.update(user, {
      gameDay: time.day, gameMonth: time.month, gameYear: time.year,
      gameHour: time.hour, gameMinute: time.minute, gameSecond: time.second
    });
    for (const coin of game.coins) {
      batch.update(doc(user, 'Coins', coin.name), {
        last24HoursValue: coin.last24HoursValue, valueLast365Days: coin.valueLast365Days,
        valueAYear: coin.valueAYear
      });
    }
    // Account transactions own cash, quantities, cost basis and capacity.
    for (const wallet of game.wallets) {
      for (const coin of wallet.coinsContent) {
        batch.update(doc(user, 'Wallets', wallet.walletName, 'CoinsContain', coin.coinName),
          {currentPrice: coin.currentPrice});
      }
    }
    batch.update(doc(db, 'UsersScore', game.uid), {
      score: portfolio(game).score, gameMode: game.mode, name: game.firstName + ' ' + game.lastName
    });
    return batch.commit();
  }

  moveCash(db: Firestore, uid: string, delta: number) {
    if (!Number.isFinite(delta) || delta === 0) throw new Error('Invalid transfer');
    const user = doc(db, 'User', uid);
    const exchange = doc(user, 'Wallets', Name.ExchangeWallet);
    return runTransaction(db, async tx => {
      const cash = (await tx.get(user)).get('accountBalance') - delta;
      const balance = (await tx.get(exchange)).get('balance') + delta;
      if (![cash, balance].every(value => Number.isFinite(value) && value >= 0)) {
        throw new Error('Insufficient balance');
      }
      tx.update(user, {accountBalance: cash});
      tx.update(exchange, {balance});
      return {cash, balance};
    });
  }

  purchase(db: Firestore, uid: string, name: string) {
    const price = WalletService.price[WalletService.walletName.indexOf(name)];
    if (!price) throw new Error('Invalid wallet');
    const user = doc(db, 'User', uid);
    const ref = doc(user, 'Wallets', name);
    return runTransaction(db, async tx => {
      const remaining = (await tx.get(user)).get('accountBalance') - price;
      if (!Number.isFinite(remaining) || remaining < 0 || (await tx.get(ref)).get('isPurchased')) {
        throw new Error('Check your balance and wallet ownership.');
      }
      tx.update(ref, {isPurchased: true});
      tx.update(user, {accountBalance: remaining});
      return remaining;
    });
  }
}
