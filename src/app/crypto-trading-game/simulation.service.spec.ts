import { GenerateRandomNum } from '../generate-random-number.service';
import { chartSeries } from './chart-series';
import { gameFixture } from './game-fixture.spec-helper';
import { portfolio } from './game-state';
import { SimulationService } from './simulation.service';

describe('Market simulation', () => {
  const simulation = new SimulationService();

  it('uses the closing prices of the completed month regardless of chart selection', () => {
    const game = gameFixture();
    spyOn(GenerateRandomNum, 'getRandomNumBasedOnAnInt').and.returnValue(39);
    expect(simulation.advance(game, 'normal')).toBeTrue();
    expect(game.time).toEqual({year: 2024, month: 3, day: 1, hour: 0, minute: 0, second: 0});
    const coin = game.coins[0];
    expect(coin.last24HoursValue.length).toBe(24);
    expect(coin.valueLast365Days.length).toBe(365);
    expect(coin.valueLast365Days[364]).toBe(39);
    expect(coin.valueAYear.length).toBe(12);
    expect(coin.valueAYear[11]).toBe(11);
    expect(portfolio(game)).toEqual(jasmine.objectContaining({score: 217, investment: 78, basis: 16}));
  });

  it('advances the year at midnight for all speeds', () => {
    for (const speed of ['normal', 'fast', 'fastest'] as const) {
      const game = gameFixture();
      Object.assign(game.time, {year: 2023, month: 12, day: 31});
      simulation.advance(game, speed);
      expect(game.time).toEqual(jasmine.objectContaining({year: 2024, month: 1, day: 1, hour: 0}));
    }
  });

  it('does not generate a new price before the next hour', () => {
    const game = gameFixture();
    game.time.second = 58;
    expect(simulation.advance(game, 'fast')).toBeFalse();
    expect(game.time.second).toBe(59);
    expect(game.coins[0].last24HoursValue[23]).toBe(10);
  });

  it('labels completed days and months across calendar boundaries without changing history', () => {
    const {coins: [coin], time} = gameFixture();
    Object.assign(time, {year: 2024, month: 1, day: 2, hour: 0});
    const week = chartSeries(coin, time, 'WEEK_CHART');
    expect(week.labels[5]).toBe('Dec 31, 2023');
    expect(week.labels[6]).toBe('Jan 1, 2024');
    expect(chartSeries(coin, time, 'DAY_CHART').labels[23]).toBe('0');
    expect(chartSeries(coin, time, 'YEAR_CHART').labels[11]).toBe('Dec 2023');
    expect(chartSeries(coin, time, 'MONTH_CHART').values.length).toBe(30);
    week.values.pop();
    expect(coin.valueLast365Days.length).toBe(365);
  });
});
