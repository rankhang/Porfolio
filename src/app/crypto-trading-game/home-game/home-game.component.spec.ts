import { User } from 'firebase/auth';
import { configureViews } from 'src/app/testing/configure-views';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HomeGameComponent } from './home-game.component';

describe('HomeGameComponent', () => {
  let component: HomeGameComponent;
  let fixture: ComponentFixture<HomeGameComponent>;

  beforeEach(async () => {
    await configureViews();

    fixture = TestBed.createComponent(HomeGameComponent);
    component = fixture.componentInstance;
    component.user = {uid: 'test'} as User;
    component.gameMode = 'Easy';
    spyOn(component, 'getUserData').and.resolveTo(true);
    spyOn(component, 'getOwnedWallets').and.resolveTo();
    spyOn(component, 'getCoinData').and.resolveTo();
    spyOn(component, 'getAllTransactionData').and.resolveTo();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('rolls over the calendar at midnight in normal mode', () => {
    component.year = 2023;
    component.month = 12;
    component.day = 31;
    component.hour = 23;
    component.minute = 59;
    component.second = 60;
    spyOn(component, 'dayChartDataUpdate');
    component.secondBasedTimer();
    component.hourBasedTimer();
    expect([component.year, component.month, component.day, component.hour]).toEqual([2024, 1, 1, 0]);
  });

  it('stops the timer and unsubscribes when leaving', () => {
    component.timer(100, 'normal');
    const clear = spyOn(window, 'clearInterval').and.callThrough();
    fixture.destroy();
    expect(clear).toHaveBeenCalled();
    expect(component.calTotalInvestmentEventSubscription.closed).toBeTrue();
  });
});
