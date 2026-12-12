import { Pipe, PipeTransform } from '@angular/core';
import { Coins } from '../models/coins.model';

@Pipe({standalone: true, name: 'coinSearch'})
export class CoinSearchPipe implements PipeTransform {
  transform(coins: Coins[], query: string) {
    const search = query.trim().toLowerCase();
    return search ? coins.filter(coin => coin.name.toLowerCase().includes(search)) : coins;
  }
}
