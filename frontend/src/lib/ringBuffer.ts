export class RingBuffer<T> {
  private readonly items: Array<T | undefined>;
  private nextWrite = 0;
  private itemCount = 0;

  constructor(public readonly capacity: number) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error(`RingBuffer capacity must be a positive integer, got ${capacity}`);
    }
    this.items = new Array<T | undefined>(capacity);
  }

  get size(): number {
    return this.itemCount;
  }

  push(item: T): void {
    this.items[this.nextWrite] = item;
    this.nextWrite = (this.nextWrite + 1) % this.capacity;
    if (this.itemCount < this.capacity) {
      this.itemCount += 1;
    }
  }

  toArray(): T[] {
    if (this.itemCount === 0) {
      return [];
    }

    const oldestIndex = this.itemCount === this.capacity ? this.nextWrite : 0;
    const values: T[] = [];
    for (let offset = 0; offset < this.itemCount; offset += 1) {
      const index = (oldestIndex + offset) % this.capacity;
      values.push(this.items[index] as T);
    }
    return values;
  }

  drain(): T[] {
    const drained = this.toArray();
    this.clear();
    return drained;
  }

  clear(): void {
    this.items.fill(undefined);
    this.nextWrite = 0;
    this.itemCount = 0;
  }
}
