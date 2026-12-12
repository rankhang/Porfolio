import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { User } from 'firebase/auth';
import { Subject } from 'rxjs';
import { AuthGuard } from './auth-guard.service';
import { AuthService } from './auth.service';

describe('AuthGuard', () => {
  let session: Subject<User | null>;
  let decisions: (boolean | UrlTree)[];

  beforeEach(() => {
    session = new Subject();
    decisions = [];
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [AuthGuard, {provide: AuthService, useValue: {user$: session}}]
    });
    TestBed.inject(AuthGuard).canActivate().subscribe(result => decisions.push(result));
  });

  it('waits for Firebase to restore the session on refresh', () => {
    expect(decisions).toEqual([]);
    session.next({uid: 'test'} as User);
    session.next(null);
    expect(decisions).toEqual([true]);
  });

  it('redirects signed-out visitors', () => {
    session.next(null);
    expect(TestBed.inject(Router).serializeUrl(decisions[0] as UrlTree)).toBe('/game');
  });

  it('redirects if restoring the session fails', () => {
    session.error(new Error('unavailable'));
    expect(decisions[0].toString()).toBe('/game');
  });
});
