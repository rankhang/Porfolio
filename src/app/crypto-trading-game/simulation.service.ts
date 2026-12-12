import { Injectable } from '@angular/core';
import { interval } from 'rxjs';
import { GenerateRandomNum } from '../generate-random-number.service';
import { GameState } from './game-state';

export type Speed = 'normal' | 'fast' | 'fastest';

@Injectable({providedIn: 'root'})
export class SimulationService {
  ticks(speed: Speed) {
    return interval(speed === 'fast' ? 1 : 100);
  }

  // Return true when new prices are available. Only the clock changes between hours.
  advance(game: GameState, speed: Speed): boolean {
    const time = game.time;
    if (speed !== 'fastest') {
      if (++time.second < 60) return false;
      time.second = 0;
      if (++time.minute < 60) return false;
      time.minute = 0;
    }
    time.hour++;
    for (const coin of game.coins) {
      const price = GenerateRandomNum.getRandomNumBasedOnAnInt(
        coin.last24HoursValue[23], GenerateRandomNum.SINGLE_MODE);
      coin.last24HoursValue.shift();
      coin.last24HoursValue.push(price);
      for (const wallet of game.wallets) {
        const holding = wallet.coinsContent.find(item => item.coinName === coin.name);
        if (holding) holding.currentPrice = price;
      }
    }
    if (time.hour < 24) return true;

    time.hour = 0;
    const monthEnd = time.day === new Date(time.year, time.month, 0).getDate();
    for (const coin of game.coins) {
      coin.valueLast365Days.shift();
      coin.valueLast365Days.push(coin.last24HoursValue[23]);
      if (monthEnd) {
        const days = coin.valueLast365Days.slice(-time.day);
        coin.valueAYear.shift();
        coin.valueAYear.push(days.reduce((sum, value) => sum + value, 0) / days.length);
      }
    }
    const tomorrow = new Date(time.year, time.month - 1, time.day + 1);
    time.day = tomorrow.getDate();
    time.month = tomorrow.getMonth() + 1;
    time.year = tomorrow.getFullYear();
    return true;
  }
}
