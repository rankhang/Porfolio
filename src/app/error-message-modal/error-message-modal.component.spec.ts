import { configureViews } from 'src/app/testing/configure-views';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ErrorMessageModalComponent } from './error-message-modal.component';

describe('ErrorMessageModalComponent', () => {
  let component: ErrorMessageModalComponent;
  let fixture: ComponentFixture<ErrorMessageModalComponent>;

  beforeEach(async () => {
    await configureViews();

    fixture = TestBed.createComponent(ErrorMessageModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
