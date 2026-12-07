import { Env } from "../core/Env";
import { Ticker } from "../core/Ticker";

const GLYPHS = "01{}<>/\\#=+*";

/** Decodes an element's text out of noise, one character at a time. */
export class ScrambleText {
  private stop: (() => void) | null = null;
  private readonly el: HTMLElement;

  constructor(el: HTMLElement) {
    this.el = el;
  }

  run(text: string, duration = 0.9, delay = 0): void {
    this.cancel();
    if (Env.reducedMotion) {
      this.el.textContent = text;
      return;
    }
    let elapsed = -delay;
    const len = text.length;
    this.el.textContent = "";
    this.stop = Ticker.shared.add((dt) => {
      elapsed += dt;
      if (elapsed < 0) return;
      const settled = Math.floor((elapsed / duration) * len);
      let out = "";
      for (let i = 0; i < len; i++) {
        const ch = text[i];
        out += i < settled || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      this.el.textContent = out;
      if (settled >= len) {
        this.el.textContent = text;
        this.cancel();
      }
    });
  }

  cancel(): void {
    this.stop?.();
    this.stop = null;
  }
}
