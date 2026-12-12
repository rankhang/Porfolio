import { configureViews } from 'src/app/testing/configure-views';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CoinGraphComponent } from './coin-graph.component';

describe('CoinGraphComponent', () => {
  let component: CoinGraphComponent;
  let fixture: ComponentFixture<CoinGraphComponent>;

  beforeEach(async () => {
    await configureViews();

    fixture = TestBed.createComponent(CoinGraphComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
