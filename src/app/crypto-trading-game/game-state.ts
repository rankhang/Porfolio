import { Coins } from '../models/coins.model';
import { OwnedWallet } from '../models/ownedWallet.model';
import { TransactionModel } from '../models/transaction.model';
import { Name } from '../name';

export interface GameTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface GameState {
  uid: string;
  firstName: string;
  lastName: string;
  mode: string;
  cash: number;
  time: GameTime;
  wallets: OwnedWallet[];
  coins: Coins[];
  transactions: TransactionModel[];
}

export function exchangeWallet(game: GameState): OwnedWallet {
  const wallet = game.wallets.find(item => item.walletName === Name.ExchangeWallet);
  if (!wallet) throw new Error('Missing exchange wallet');
  return wallet;
}

export function portfolio(game: GameState) {
  const exchange = exchangeWallet(game);
  let score = game.cash;
  let investment = 0;
  let basis = 0;
  for (const wallet of game.wallets) {
    score += wallet.balance;
    for (const coin of wallet.coinsContent) {
      const value = coin.currentPrice * coin.amount;
      score += value;
      if (wallet === exchange) {
        investment += value;
        basis += coin.totalInvestment;
      }
    }
  }
  return {score, investment, basis, balances: [
    {name: 'Cash', amount: game.cash},
    {name: 'Exchange Fund', amount: exchange.balance},
    {name: 'Total', amount: game.cash + exchange.balance}
  ]};
}
