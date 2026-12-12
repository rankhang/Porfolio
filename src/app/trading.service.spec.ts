import { OwnedCoin } from './models/ownedCoin.model';
import { calculateTrade, Order } from './trading.service';

describe('Trade accounting', () => {
  const sale: Order = {side: 'sell', quantity: 5, spend: null, day: 1, month: 1,
    year: 2022, price: 12, coin: 'BigCoin'};
  const holding = new OwnedCoin('BigCoin', 10, 100, 8);

  it('credits the exchange and prorates cost basis without mutating the source', () => {
    const result = calculateTrade(sale, 100, holding);
    expect(result.balance).toBe(160);
    expect(result.position).toEqual(new OwnedCoin('BigCoin', 5, 50, 12));
    expect(holding.amount).toBe(10);
  });

  it('removes a position on a full sale', () => {
    expect(calculateTrade({...sale, quantity: 10}, 0, holding).position).toBeNull();
  });

  it('allows spending the full cash balance', () => {
    const result = calculateTrade({...sale, side: 'buy'}, 60, holding);
    expect(result.balance).toBe(0);
    expect(result.position?.totalInvestment).toBe(160);
  });

  it('records the exact cash spent on a fractional purchase', () => {
    const result = calculateTrade({...sale, side: 'buy', quantity: null, spend: 1}, 10);
    expect(result.quantity).toBe(0.08333333);
    expect(result.position?.totalInvestment).toBe(1);
    expect(result.balance).toBe(9);
  });

  it('rejects invalid amounts, overdrafts and overselling', () => {
    for (const quantity of [0, -1, NaN, Infinity, 11]) {
      expect(() => calculateTrade({...sale, quantity}, 100, holding)).toThrow();
    }
    expect(() => calculateTrade({...sale, side: 'buy'}, 59)).toThrow();
    expect(() => calculateTrade({...sale, price: 0}, 100, holding)).toThrow();
  });
});
