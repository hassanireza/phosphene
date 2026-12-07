export interface GestureHandlers {
  /** A plain tap or click. */
  onTap(): void;
  /** Two quick taps; `side` is where on the frame they landed. */
  onDoubleTap(side: "left" | "center" | "right"): void;
  /** A quick horizontal flick, used to move between films. */
  onSwipe(dir: -1 | 1): void;
}

const SWIPE_MIN = 56;
const TAP_SLOP = 10;
const DOUBLE_TAP_MS = 260;

/**
 * Pointer gestures for the video frame. Anything inside an element marked
 * `data-no-gesture` (the control bar and buttons) is ignored, so scrubbing
 * never triggers a swipe. On touch the single tap waits one double-tap window;
 * with a mouse it fires at once.
 */
export class FrameGestures {
  private startX = 0;
  private startY = 0;
  private startT = 0;
  private tracking = false;
  private pendingTap = 0;
  private lastTapT = 0;
  private lastTapSide: "left" | "center" | "right" = "center";

  private readonly el: HTMLElement;
  private readonly handlers: GestureHandlers;

  constructor(el: HTMLElement, handlers: GestureHandlers) {
    this.el = el;
    this.handlers = handlers;
    el.addEventListener("pointerdown", this.onDown);
    el.addEventListener("pointerup", this.onUp);
    el.addEventListener("pointercancel", this.onCancel);
  }

  dispose(): void {
    window.clearTimeout(this.pendingTap);
    this.el.removeEventListener("pointerdown", this.onDown);
    this.el.removeEventListener("pointerup", this.onUp);
    this.el.removeEventListener("pointercancel", this.onCancel);
  }

  private ignored(e: PointerEvent): boolean {
    return e.target instanceof Element && e.target.closest("[data-no-gesture]") !== null;
  }

  private readonly onDown = (e: PointerEvent): void => {
    if (this.ignored(e) || (e.pointerType === "mouse" && e.button !== 0)) return;
    this.tracking = true;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.startT = performance.now();
  };

  private readonly onCancel = (): void => {
    this.tracking = false;
  };

  private readonly onUp = (e: PointerEvent): void => {
    if (!this.tracking) return;
    this.tracking = false;
    const dx = e.clientX - this.startX;
    const dy = e.clientY - this.startY;
    const dt = performance.now() - this.startT;

    if (Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 1.6 && dt < 700) {
      this.handlers.onSwipe(dx < 0 ? 1 : -1);
      return;
    }
    if (Math.hypot(dx, dy) > TAP_SLOP || dt > 450) return;

    const rect = this.el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const side = x < 0.33 ? "left" : x > 0.67 ? "right" : "center";

    if (e.pointerType === "mouse") {
      this.handlers.onTap();
      return;
    }

    const now = performance.now();
    if (this.pendingTap && now - this.lastTapT < DOUBLE_TAP_MS) {
      window.clearTimeout(this.pendingTap);
      this.pendingTap = 0;
      this.handlers.onDoubleTap(side);
      return;
    }
    this.lastTapT = now;
    this.lastTapSide = side;
    this.pendingTap = window.setTimeout(() => {
      this.pendingTap = 0;
      this.handlers.onTap();
    }, DOUBLE_TAP_MS);
  };

  /** Side of the last registered touch tap (for tests and debugging). */
  get lastSide(): "left" | "center" | "right" {
    return this.lastTapSide;
  }
}
