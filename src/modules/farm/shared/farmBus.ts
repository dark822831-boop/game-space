/**
 * Локальная шина событий фермы (глобальный EventMap в ядре не расширяем).
 * Используется для передачи тапа из HTML-слоя управления в 3D-сцену.
 */

export interface FarmEventMap {
  /** Одиночный тап. Координаты в NDC (-1..1). */
  tap: { ndcX: number; ndcY: number };
}

type Handler<K extends keyof FarmEventMap> = (payload: FarmEventMap[K]) => void;

const listeners = new Map<keyof FarmEventMap, Set<Handler<never>>>();

export const farmBus = {
  on<K extends keyof FarmEventMap>(event: K, handler: Handler<K>): () => void {
    let set = listeners.get(event);
    if (!set) {
      set = new Set();
      listeners.set(event, set);
    }
    set.add(handler as Handler<never>);
    return () => {
      set!.delete(handler as Handler<never>);
    };
  },

  emit<K extends keyof FarmEventMap>(event: K, payload: FarmEventMap[K]) {
    const set = listeners.get(event);
    if (!set) return;
    set.forEach((handler) => (handler as Handler<K>)(payload));
  },
};
