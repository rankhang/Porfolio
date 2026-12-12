import { Injectable, signal } from '@angular/core';

interface Message {
  detail: string;
  summary?: string;
  duration?: number;
}

@Injectable({providedIn: 'root'})
export class ToastService {
  private readonly current = signal<(Message & {kind: 'success' | 'error'}) | null>(null);
  readonly message = this.current.asReadonly();
  private timeout?: ReturnType<typeof setTimeout>;

  success(message: Message) { this.show(message, 'success'); }
  error(message: Message) { this.show(message, 'error'); }

  dismiss() {
    clearTimeout(this.timeout);
    this.current.set(null);
  }

  private show(message: Message, kind: 'success' | 'error') {
    this.dismiss();
    this.current.set({...message, kind});
    this.timeout = setTimeout(() => this.dismiss(), message.duration ?? 5000);
  }
}
