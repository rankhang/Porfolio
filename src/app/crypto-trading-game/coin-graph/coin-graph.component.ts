import { Component, Input, OnChanges } from '@angular/core';
import { ChartConfiguration } from 'chart.js';
import { Coins } from '../../models/coins.model';
import { chartSeries, Period } from '../chart-series';

@Component({
  selector: 'app-coin-graph',
  templateUrl: './coin-graph.component.html',
  styleUrls: ['./coin-graph.component.css']
})
export class CoinGraphComponent implements OnChanges {
  @Input() coin = new Coins('', 0);
  @Input() chosenChart: Period = 'WEEK_CHART';
  @Input() series: ReturnType<typeof chartSeries> = {labels: [], values: []};

  lineChartData: ChartConfiguration['data'] = {datasets: []};
  readonly lineChartOptions: ChartConfiguration['options'] = {
    elements: {line: {tension: 0.5}},
    plugins: {legend: {display: true}}
  };

  ngOnChanges() {
    this.lineChartData = {
      labels: this.series.labels,
      datasets: [{
        data: this.series.values, label: this.coin.name,
        backgroundColor: 'rgba(245, 230, 24,0.3)', borderColor: 'rgba(148,159,177,1)',
        pointBackgroundColor: 'rgba(148,159,177,1)', pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff', pointHoverBorderColor: 'rgba(148,159,177,0.8)',
        fill: 'origin'
      }]
    };
  }
}
