/** Armazenamento circular limitado; snapshots em ordem cronológica. */
export class RingBuffer<T> {
  private items: (T | undefined)[];
  private cursor = 0;
  private count = 0;
  constructor(private capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1)
      throw new Error("Capacidade inválida.");
    this.items = new Array<T | undefined>(capacity);
  }
  push(item: T) {
    this.items[this.cursor] = item;
    this.cursor = (this.cursor + 1) % this.capacity;
    this.count = Math.min(this.count + 1, this.capacity);
  }
  values(): T[] {
    return Array.from(
      { length: this.count },
      (_, i) =>
        this.items[
          (this.cursor - this.count + i + this.capacity) % this.capacity
        ] as T,
    );
  }
  clear() {
    this.items = new Array<T | undefined>(this.capacity);
    this.cursor = 0;
    this.count = 0;
  }
}
