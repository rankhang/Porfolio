import { initializeApp } from 'firebase/app';
import { environment } from '../../environments/environment';

export class initializeFirebase {
  static initialize() {
    return initializeApp(environment.firebase);
  }
}
