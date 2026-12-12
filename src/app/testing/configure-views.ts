import { GameStore } from "../crypto-trading-game/game-store.service";
import { initializeApp } from "firebase/app";
import { initializeFirebase } from "../firebase/initialize-firebase";
import { TestBed } from '@angular/core/testing';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { AppViewsModule } from '../app.module';
import { AuthService } from '../auth.service';

export function configureViews() {
  spyOn(initializeFirebase, "initialize").and.returnValue(initializeApp({apiKey: "test", projectId: "demo-portfolio", appId: "test"}, "unit-tests"));
  return TestBed.configureTestingModule({
    imports: [AppViewsModule, RouterTestingModule, NoopAnimationsModule],
    providers: [
      GameStore,
      {provide: AuthService, useValue: {user$: of(null)}},
      {provide: MatDialogRef, useValue: {close: jasmine.createSpy('close')}},
      {provide: MAT_DIALOG_DATA, useValue: {}}
    ],
    errorOnUnknownElements: true,
    errorOnUnknownProperties: true
  }).compileComponents();
}
