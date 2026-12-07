export class MathUtil {
  private constructor() {}

  static clamp(v: number, lo = 0, hi = 1): number {
    return v < lo ? lo : v > hi ? hi : v;
  }

  static lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  /** Frame rate independent exponential smoothing. */
  static damp(current: number, target: number, lambda: number, dt: number): number {
    return MathUtil.lerp(current, target, 1 - Math.exp(-lambda * dt));
  }

  static pad2(n: number): string {
    return n < 10 ? `0${n}` : `${n}`;
  }

  /** 83.4 -> "1:23" */
  static clock(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const s = Math.floor(seconds);
    return `${Math.floor(s / 60)}:${MathUtil.pad2(s % 60)}`;
  }
}
