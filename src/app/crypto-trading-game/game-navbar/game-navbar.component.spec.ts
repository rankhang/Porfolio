import { configureViews } from 'src/app/testing/configure-views';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameNavbarComponent } from './game-navbar.component';

describe('GameNavbarComponent', () => {
  let component: GameNavbarComponent;
  let fixture: ComponentFixture<GameNavbarComponent>;

  beforeEach(async () => {
    await configureViews();

    fixture = TestBed.createComponent(GameNavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
