export type TickFn = (dt: number, time: number) => void;

/**
 * One shared requestAnimationFrame loop. Everything that animates per frame
 * subscribes here, so the page never runs more than a single rAF and the loop
 * sleeps completely when nobody is listening.
 */
export class Ticker {
  private static instance: Ticker | null = null;

  static get shared(): Ticker {
    if (!Ticker.instance) Ticker.instance = new Ticker();
    return Ticker.instance;
  }

  private readonly fns = new Set<TickFn>();
  private raf = 0;
  private last = 0;
  private clock = 0;

  private constructor() {}

  add(fn: TickFn): () => void {
    this.fns.add(fn);
    this.start();
    return () => {
      this.fns.delete(fn);
      if (this.fns.size === 0) this.stop();
    };
  }

  private start(): void {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private readonly frame = (now: number): void => {
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    this.clock += dt;
    for (const fn of [...this.fns]) fn(dt, this.clock);
    this.raf = this.fns.size > 0 ? requestAnimationFrame(this.frame) : 0;
  };
}
