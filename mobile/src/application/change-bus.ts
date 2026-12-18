import type { ChangeBus, ChangeTopic } from '@/application/core-service';

export class AppChangeBus implements ChangeBus {
  private readonly listeners = new Set<(topics: readonly ChangeTopic[]) => void>();

  publish(...topics: ChangeTopic[]): void {
    this.listeners.forEach((listener) => listener(topics));
  }

  subscribe(listener: (topics: readonly ChangeTopic[]) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
