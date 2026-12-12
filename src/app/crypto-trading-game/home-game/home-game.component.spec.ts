import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { User } from 'firebase/auth';
import { of } from 'rxjs';
import { AuthService } from '../../auth.service';
import { configureViews } from '../../testing/configure-views';
import { gameFixture } from '../game-fixture.spec-helper';
import { GameRepository } from '../game-repository.service';
import { SimulationService } from '../simulation.service';
import { HomeGameComponent } from './home-game.component';

describe('HomeGameComponent', () => {
  let fixture: ComponentFixture<HomeGameComponent>;
  let component: HomeGameComponent;
  let repository: GameRepository;

  beforeEach(async () => {
    await configureViews();
    TestBed.overrideProvider(AuthService, {useValue: {user$: of({uid: 'test'} as User)}});
    repository = TestBed.inject(GameRepository);
    spyOn(repository, 'load').and.resolveTo(gameFixture());
    spyOn(repository, 'save').and.resolveTo();
    fixture = TestBed.createComponent(HomeGameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders the loaded session with one trade dialog', () => {
    expect(fixture.nativeElement.querySelectorAll('#tradeCoinModal').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('$70.00');
  });

  it('stops the clock and closes the session on navigation', fakeAsync(() => {
    const advance = spyOn(TestBed.inject(SimulationService), 'advance').and.callThrough();
    const complete = jasmine.createSpy('complete');
    component.store.view$.subscribe({complete});
    component.store.play('normal');
    tick(100);
    fixture.destroy();
    tick(200);
    expect(advance).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalled();
  }));

  it('saves before changing speed and leaves only one timer running', fakeAsync(() => {
    const advance = spyOn(TestBed.inject(SimulationService), 'advance').and.callThrough();
    component.store.play('normal');
    component.startTime('fastest', 'WEEK_CHART');
    tick(100);
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(advance).toHaveBeenCalledTimes(1);
    expect(component.store.speed).toBe('fastest');
    fixture.destroy();
  }));
});
