import type { EventMap } from '../types';

type EventCallback<T> = (data: T) => void;

class EventBus<T extends Record<string, any>> {
  private listeners: Map<keyof T, Set<EventCallback<any>>> = new Map();

  on<K extends keyof T>(event: K, callback: EventCallback<T[K]>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    return () => this.off(event, callback);
  }

  off<K extends keyof T>(event: K, callback: EventCallback<T[K]>) {
    this.listeners.get(event)?.delete(callback);
  }

  once<K extends keyof T>(event: K, callback: EventCallback<T[K]>): () => void {
    const off = this.on(event, (data) => {
      off();
      callback(data);
    });

    return off;
  }

  emit<K extends keyof T>(event: K, data: T[K]) {
    this.listeners.get(event)?.forEach((cb) => cb(data));
  }

  clear<K extends keyof T>(event?: K) {
    if (event !== undefined) {
      this.listeners.delete(event);
      return;
    }

    this.listeners.clear();
  }
}

export const globalBus = new EventBus<EventMap>();