// Помощник для интерфейса: меняет DOM, только если значение поменялось.
// Интерфейс обновляется каждый кадр, а лишние изменения DOM замедляют страницу.

export class SyncCache {
  constructor() {
    this.values = new Map();
  }

  sync(key, value, apply) {
    if (this.values.has(key) && this.values.get(key) === value) return;
    this.values.set(key, value);
    apply(value);
  }

  /** Забыть одно значение — при следующем sync оно применится заново. */
  forget(key) {
    this.values.delete(key);
  }

  /** Забыть всё — при следующем sync всё перерисуется (например, после смены языка). */
  reset() {
    this.values.clear();
  }
}
