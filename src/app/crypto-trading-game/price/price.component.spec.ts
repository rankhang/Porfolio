import { Coins } from 'src/app/models/coins.model';
import { configureViews } from 'src/app/testing/configure-views';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PriceComponent } from './price.component';

describe('PriceComponent', () => {
  let component: PriceComponent;
  let fixture: ComponentFixture<PriceComponent>;

  beforeEach(async () => {
    await configureViews();

    fixture = TestBed.createComponent(PriceComponent);
    component = fixture.componentInstance;
    component.selectedCoin = new Coins('BigCoin', 12);
    component.selectedCoin.last24HoursValue = Array(24).fill(12);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
