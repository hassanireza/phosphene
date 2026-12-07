import { Ticker } from "../core/Ticker";
import { GlitchField } from "./GlitchField";

const pct = (min: number, max: number): string => `${(min + Math.random() * (max - min)).toFixed(1)}%`;

/**
 * Writes the shared glitch level into CSS custom properties on an element:
 * `--g` (0..1) plus randomised clip slices that re-roll on every burst.
 * Stylesheets decide what the numbers do.
 */
export class GlitchBinder {
  private stop: (() => void) | null = null;
  private seed = -1;
  private readonly el: HTMLElement;

  constructor(el: HTMLElement) {
    this.el = el;
  }

  start(): void {
    if (this.stop) return;
    this.stop = Ticker.shared.add(this.tick);
  }

  dispose(): void {
    this.stop?.();
    this.stop = null;
  }

  private readonly tick = (): void => {
    const field = GlitchField.shared;
    const level = field.level < 0.01 ? 0 : field.level;
    this.el.style.setProperty("--g", level.toFixed(3));
    if (field.seed !== this.seed && level > 0) {
      this.seed = field.seed;
      const a = Math.random() * 70;
      const b = Math.random() * 70;
      this.el.style.setProperty("--c1t", `${a.toFixed(1)}%`);
      this.el.style.setProperty("--c1b", pct(100 - a - 28, 100 - a - 4));
      this.el.style.setProperty("--c2t", `${b.toFixed(1)}%`);
      this.el.style.setProperty("--c2b", pct(100 - b - 28, 100 - b - 4));
    }
  };
}
