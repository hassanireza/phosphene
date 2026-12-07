import { MathUtil } from "../core/math";
import { ScrollMonitor } from "../core/ScrollMonitor";
import { Ticker } from "../core/Ticker";

/**
 * The single source of "how glitched is the page right now". Scroll speed,
 * pointer speed, scheduled random bursts and explicit kicks (opening a film)
 * all feed one level between 0 and 1. The hero shader, the title and the
 * cards all read it, so the whole site flickers together.
 */
export class GlitchField {
  private static instance: GlitchField | null = null;

  static get shared(): GlitchField {
    if (!GlitchField.instance) GlitchField.instance = new GlitchField();
    return GlitchField.instance;
  }

  level = 0;
  burst = 0;
  /** Changes on every burst so consumers can re-roll their random slices. */
  seed = 0;

  private pointer = 0;
  private kicked = 0;
  private nextBurst = 1.2;
  private lastX = 0;
  private lastY = 0;

  private constructor() {
    window.addEventListener("pointermove", this.onPointer, { passive: true });
    Ticker.shared.add(this.update);
  }

  kick(amount: number): void {
    this.kicked = Math.max(this.kicked, amount);
    this.seed = Math.random();
  }

  private readonly onPointer = (e: PointerEvent): void => {
    const d = Math.hypot(e.clientX - this.lastX, e.clientY - this.lastY);
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.pointer = MathUtil.clamp(this.pointer + d / 900);
  };

  private readonly update = (dt: number, t: number): void => {
    if (t > this.nextBurst) {
      this.burst = 1;
      this.seed = Math.random();
      this.nextBurst = t + 2.2 + Math.random() * 4.5;
    }
    this.burst *= Math.exp(-dt * 6);
    this.pointer *= Math.exp(-dt * 3.2);
    this.kicked *= Math.exp(-dt * 4.5);
    const scroll = ScrollMonitor.shared.energy;
    this.level = MathUtil.clamp(Math.max(scroll, this.pointer * 0.55, this.burst * 0.7, this.kicked));
  };
}
