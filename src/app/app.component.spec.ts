import { configureViews } from 'src/app/testing/configure-views';
import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await configureViews();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('renders the router outlet and notifications', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('router-outlet')).toBeTruthy();
    fixture.componentInstance.toast.success({detail: 'Saved'});
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[aria-live]').textContent).toContain('Saved');
    fixture.nativeElement.querySelector('[aria-label="Dismiss"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.alert')).toBeNull();
  });
});
