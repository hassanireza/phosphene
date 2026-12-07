import { MathUtil } from "./math";
import { Ticker } from "./Ticker";

/**
 * Smoothed scroll telemetry. `energy` (0..1) rises with scroll speed and is the
 * main driver of glitch intensity; `progress` (0..1) is the page position.
 */
export class ScrollMonitor {
  private static instance: ScrollMonitor | null = null;

  static get shared(): ScrollMonitor {
    if (!ScrollMonitor.instance) ScrollMonitor.instance = new ScrollMonitor();
    return ScrollMonitor.instance;
  }

  velocity = 0;
  energy = 0;
  progress = 0;
  y = 0;
  private lastY = 0;

  private constructor() {
    this.y = this.lastY = window.scrollY;
    Ticker.shared.add(this.update);
  }

  private readonly update = (dt: number): void => {
    if (dt <= 0) return;
    this.y = window.scrollY;
    const raw = (this.y - this.lastY) / dt;
    this.lastY = this.y;
    this.velocity = MathUtil.damp(this.velocity, raw, 10, dt);
    this.energy = MathUtil.clamp(Math.abs(this.velocity) / 2600);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    this.progress = max > 0 ? MathUtil.clamp(this.y / max) : 0;
  };
}
