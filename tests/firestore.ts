// Always connect to a local emulator, even if the shell has production credentials.
import assert from 'node:assert/strict';
import {initializeApp} from 'firebase/app';
import {collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore,
  setDoc, terminate, updateDoc, writeBatch} from 'firebase/firestore';
import {TradingService, Order} from '../src/app/trading.service';
import {OwnedWallet} from '../src/app/models/ownedWallet.model';
import {OwnedCoin} from '../src/app/models/ownedCoin.model';
import {GameRepository} from '../src/app/crypto-trading-game/game-repository.service';
import {CoinService} from '../src/app/coin.service';
import {WalletService} from '../src/app/wallet.service';
import {Name} from '../src/app/name';

const uid = 'player-' + Date.now();
const email = 'test@example.invalid';
const db = getFirestore(initializeApp({projectId: 'demo-portfolio'}));
connectFirestoreEmulator(db, '127.0.0.1', 8580, {mockUserToken: {sub: uid, email}});

async function check() {
  const user = doc(db, 'User', uid);
  const exchange = new OwnedWallet(Name.ExchangeWallet, 0, [], true, 100, 'exchange', 12);
  const asset = new OwnedCoin('BigCoin', 10, 100, 12);
  const source = new OwnedWallet('Hard Zip Nano', 1, [asset], true, 0, 'other', 4);
  const walletRef = (wallet: OwnedWallet) => doc(user, 'Wallets', wallet.walletName);
  const position = (wallet: OwnedWallet) => doc(walletRef(wallet), 'CoinsContain', asset.coinName);
  const batch = writeBatch(db);
  const repository = new GameRepository();
  assert.equal(await repository.load(db, uid), 'sign-up');
  batch.set(user, {email, fname: 'Test', lname: 'Player', gameYear: 2024, gameMonth: 2,
    gameDay: 29, gameHour: 23, gameMinute: 59, gameSecond: 59});
  for (const name of CoinService.coinName) {
    batch.set(doc(user, 'Coins', name), {
      name, initialPrice: 12, last24HoursValue: Array(24).fill(12),
      valueLast365Days: Array(368).fill(12), valueAYear: Array(12).fill(12)
    });
  }
  for (const name of WalletService.walletName.slice(2)) {
    batch.set(doc(user, 'Wallets', name), {
      currentCapacity: 0, isPurchased: false, balance: 0, maxCap: 8, addressId: name
    });
  }
  batch.set(doc(db, 'UsersScore', uid), {name: 'Test', joinedDate: new Date(), score: 0});
  for (const wallet of [exchange, source]) {
    const {currentCapacity, maxCap, balance, isPurchased} = wallet;
    batch.set(walletRef(wallet), {currentCapacity, maxCap, balance, isPurchased});
  }
  batch.set(position(source), {...asset});
  await batch.commit();
  assert.equal(await repository.load(db, uid), 'game-mode');
  await updateDoc(user, {mode: 'Easy', accountBalance: 500});
  await assert.rejects(getDoc(doc(db, 'User', 'someone-else')), {code: 'permission-denied'});
  await assert.rejects(setDoc(doc(db, 'User', 'someone-else'), {email}), {code: 'permission-denied'});

  const service = new TradingService();
  const sale: Order = {side: 'sell', price: 12, quantity: 5, coin: asset.coinName,
    spend: null, day: 1, month: 1, year: 2022};
  const sell = () => service.execute(db, uid, exchange, source, sale);
  console.log('selling');
  await sell();
  assert.equal(exchange.balance, 160);
  assert.equal((await getDoc(walletRef(exchange))).get('balance'), 160);
  assert.equal((await getDoc(walletRef(source))).get('balance'), 0);
  assert.equal((await getDoc(position(source))).get('totalInvestment'), 50);
  assert.equal((await getDoc(user)).get('accountBalance'), 500);
  console.log('selling');
  await sell();
  assert.equal((await getDoc(position(source))).exists(), false);
  assert.equal((await getDoc(walletRef(source))).get('currentCapacity'), 0);
  assert.equal(exchange.balance, 220);
  await assert.rejects(sell());
  const history = await getDocs(collection(user, 'Transactions'));
  assert.equal(history.size, 2);
  assert.equal(history.docs[0].get('coinPrice'), 12);
  assert.equal(new Set(history.docs.map(d => d.get('transactionNumber'))).size, 2);
  console.log('buying');
  await service.execute(db, uid, exchange, source, {...sale, side: 'buy', quantity: null, spend: 60});
  console.log('transferring');
  await service.transfer(db, uid, exchange, source, asset.coinName, 2);
  assert.equal((await getDoc(position(source))).get('totalInvestment'), 24);
  assert.equal((await getDoc(position(exchange))).get('amount'), 3);
  await assert.rejects(service.transfer(db, uid, exchange, exchange, asset.coinName, 1));
  // The denied update must roll back the entire batch.
  const denied = writeBatch(db);
  denied.update(walletRef(exchange), {balance: 0});
  denied.update(walletRef(source), {balance: -1});
  await assert.rejects(denied.commit(), {code: 'permission-denied'});
  assert.equal((await getDoc(walletRef(exchange))).get('balance'), 160);
  const loaded = await repository.load(db, uid);
  assert.ok(typeof loaded !== 'string');
  assert.equal(loaded.coins[0].valueLast365Days.length, 365);
  assert.equal(loaded.transactions.length, 3);
  assert.equal(loaded.wallets[0].coinsContent[0].amount, 3);
  assert.deepEqual(await repository.moveCash(db, uid, 25), {cash: 475, balance: 185});
  assert.deepEqual(await repository.moveCash(db, uid, -10), {cash: 485, balance: 175});
  await assert.rejects(repository.moveCash(db, uid, -200));
  const name = WalletService.walletName[2];
  assert.equal(await repository.purchase(db, uid, name), 365);
  await assert.rejects(repository.purchase(db, uid, name));
  // A simulation snapshot taken before the transfers must not overwrite newer balances.
  loaded.time.second = 15;
  await repository.save(db, loaded);
  const saved = await repository.load(db, uid);
  assert.ok(typeof saved !== 'string');
  assert.equal(saved.time.second, 15);
  assert.equal(saved.cash, 365);
  assert.equal(saved.wallets[0].balance, 175);
  assert.equal(saved.wallets[2].isPurchased, true);
  console.log('Firestore ownership, trading, transfers, rollback, purchases and save/load passed.');
}

check().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => terminate(db));
