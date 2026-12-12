import { Coins } from '../models/coins.model';
import { Month } from '../models/month.model';
import { GameTime } from './game-state';

export type Period = 'DAY_CHART' | 'WEEK_CHART' | 'MONTH_CHART' | 'YEAR_CHART';

export function chartSeries(coin: Coins, time: GameTime, period: Period) {
  const {year, month, day, hour} = time;
  if (period === 'DAY_CHART') {
    const values = coin.last24HoursValue.slice();
    return {values, labels: values.map((_, i) => String((hour + 1 + i) % 24))};
  }
  if (period === 'YEAR_CHART') {
    const values = coin.valueAYear.slice();
    const labels = values.map((_, i) => {
      const date = new Date(year, month - 1 - values.length + i, 1);
      return Month.months[date.getMonth()] + ' ' + date.getFullYear();
    });
    return {values, labels};
  }
  const values = coin.valueLast365Days.slice(period === 'WEEK_CHART' ? -7 : -30);
  const labels = values.map((_, i) => {
    const date = new Date(year, month - 1, day - values.length + i);
    return Month.months[date.getMonth()] + ' ' + date.getDate() + ', ' + date.getFullYear();
  });
  return {values, labels};
}
