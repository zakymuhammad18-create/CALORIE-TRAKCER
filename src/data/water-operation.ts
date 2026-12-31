import type { WaterEntry } from './types';

/** One explicitly confirmed write at a time. A rejected/ambiguous request
 * keeps the exact operation ID, volume and timestamp until the user retries it.
 * This in-memory controller is scoped to one account session (not an offline queue). */
export class WaterOperation {
  private candidate: WaterEntry | null = null;
  private running = false;
  constructor(private readonly write: (entry: WaterEntry) => Promise<void>) {}
  get pending(): WaterEntry | null { return this.candidate ? { ...this.candidate } : null; }
  get busy(): boolean { return this.running; }
  async submit(entry: WaterEntry) {
    if (this.candidate || this.running) throw new Error('Water write still pending');
    this.candidate = { ...entry };
    return this.retry();
  }
  async retry() {
    if (this.running || !this.candidate) throw new Error('No water write available to retry');
    const row = { ...this.candidate };
    this.running = true;
    try {
      await this.write(row);
      this.candidate = null;
      return row;
    } finally { this.running = false; }
  }
}
