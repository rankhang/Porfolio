import { Injectable } from '@angular/core';
import { collection, doc, DocumentReference, Firestore, runTransaction, Transaction } from 'firebase/firestore';
import { OwnedCoin } from './models/ownedCoin.model';
import { OwnedWallet } from './models/ownedWallet.model';
import { TransactionModel } from './models/transaction.model';
import { Name } from './name';

export interface Order {
  side: 'buy' | 'sell';
  coin: string;
  price: number;
  quantity: number | null;
  spend: number | null;
  day: number;
  month: number;
  year: number;
}

function requireValid(valid: boolean, message: string): asserts valid {
  if (!valid) throw new Error(message);
}

function positive(value: number) {
  return Number.isFinite(value) && value > 0;
}

export function calculateTrade(order: Order, balance: number, holding?: OwnedCoin) {
  const {side, price, coin, spend} = order;
  requireValid(positive(price) && Number.isFinite(balance) && balance >= 0, 'Invalid price or balance');
  const buying = side === 'buy';
  const quantity = order.quantity ?? Number(((spend ?? 0) / price).toFixed(8));
  requireValid(positive(quantity) && (buying || order.quantity != null), 'Invalid quantity');
  const total = order.quantity == null ? spend! : quantity * price;
  requireValid(positive(total), 'Invalid order total');
  const amount = holding?.amount ?? 0;
  const basis = holding?.totalInvestment ?? 0;
  requireValid(buying ? total <= balance : quantity <= amount, 'Insufficient funds or coins');
  const remaining = buying ? amount + quantity : amount - quantity;
  const investment = buying ? basis + total : basis * (remaining / amount);
  const nextBalance = buying ? balance - total : balance + total;
  requireValid([remaining, investment, nextBalance].every(Number.isFinite), 'Invalid trade');
  return {
    balance: nextBalance, quantity, total,
    position: remaining === 0 ? null : new OwnedCoin(coin, remaining, investment, price)
  };
}

// Reject stale local holdings instead of overwriting a trade from another tab.
async function readPosition(tx: Transaction, user: DocumentReference, wallet: OwnedWallet, coin: string) {
  const ref = doc(user, 'Wallets', wallet.walletName);
  const asset = doc(ref, 'CoinsContain', coin);
  const [state, stored] = await Promise.all([tx.get(ref), tx.get(asset)]);
  const holding = wallet.coinsContent.find(item => item.coinName === coin);
  const capacity = state.get('currentCapacity');
  requireValid(state.get('isPurchased') === true && capacity === wallet.coinsContent.length &&
    stored.exists() === !!holding && stored.get('amount') === holding?.amount &&
    stored.get('totalInvestment') === holding?.totalInvestment, 'Wallet changed. Reload and retry.');
  requireValid(!!holding || capacity < state.get('maxCap'), 'Wallet is full');
  return {
    holding,
    write(position: OwnedCoin | null) {
      const count = capacity + Number(!!position) - Number(!!holding);
      if (position) tx.set(asset, {...position});
      else tx.delete(asset);
      if (count !== capacity) tx.update(ref, {currentCapacity: count});
      return () => {
        wallet.currentCapacity = count;
        wallet.coinsContent = wallet.coinsContent.filter(item => item.coinName !== coin);
        if (position) wallet.coinsContent.push(position);
      };
    }
  };
}

@Injectable({providedIn: 'root'})
export class TradingService {
  async execute(db: Firestore, uid: string, exchange: OwnedWallet, source: OwnedWallet, order: Order) {
    const user = doc(db, 'User', uid);
    const cash = doc(user, 'Wallets', Name.ExchangeWallet);
    const history = doc(collection(user, 'Transactions'));
    const {side, coin, price, day, month, year} = order;
    const wallet = side === 'buy' ? exchange : source;
    const result = await runTransaction(db, async tx => {
      const position = await readPosition(tx, user, wallet, coin);
      const balance = (await tx.get(cash)).get('balance');
      const trade = calculateTrade(order, balance, position.holding);
      // Existing games used a shared counter. Start each user's sequence above legacy IDs.
      const previous = (await tx.get(user)).get('lastOrderNumber') ?? Date.now();
      const transactionNumber = previous + 1;
      const record = new TransactionModel(trade.total, day, month, year, coin, trade.quantity,
        side, price, transactionNumber, side === 'buy' ? 'green' : 'red');
      tx.update(user, {lastOrderNumber: transactionNumber});
      tx.update(cash, {balance: trade.balance});
      const {price: coinPrice, coinAmount: transactionAmount, ...fields} = record;
      tx.set(history, {...fields, coinPrice, transactionAmount});
      return {record, balance: trade.balance, apply: position.write(trade.position)};
    });
    result.apply();
    exchange.balance = result.balance;
    return result.record;
  }

  async transfer(db: Firestore, uid: string, from: OwnedWallet, to: OwnedWallet,
                 coin: string, quantity: number) {
    requireValid(from.walletName !== to.walletName && positive(quantity), 'Invalid transfer');
    const user = doc(db, 'User', uid);
    const updates = await runTransaction(db, async tx => {
      const source = await readPosition(tx, user, from, coin);
      const destination = await readPosition(tx, user, to, coin);
      const asset = source.holding;
      requireValid(!!asset && quantity <= asset.amount, 'Insufficient coins');
      const remaining = asset.amount - quantity;
      const basis = asset.totalInvestment * (remaining / asset.amount);
      const other = destination.holding;
      return [
        source.write(remaining ? new OwnedCoin(coin, remaining, basis, asset.currentPrice) : null),
        destination.write(new OwnedCoin(coin, (other?.amount ?? 0) + quantity,
          (other?.totalInvestment ?? 0) + (asset.totalInvestment - basis), asset.currentPrice))
      ];
    });
    updates.forEach(apply => apply());
  }
}
