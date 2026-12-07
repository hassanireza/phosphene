type NetworkInformationLike = { saveData?: boolean };

/** Read-only facts about the device and the build. */
export class Env {
  private constructor() {}

  static get baseUrl(): string {
    return import.meta.env.BASE_URL;
  }

  /**
   * "posters/a.webp" -> "<base>posters/a.webp".
   * A full http(s) URL passes through untouched, which is how films stream
   * from the portfolio site instead of being uploaded to this repo.
   */
  static asset(path: string): string {
    if (/^https?:\/\//i.test(path)) return path;
    return `${Env.baseUrl}${path.replace(/^\/+/, "")}`;
  }

  static get reducedMotion(): boolean {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /** True for a mouse or trackpad, false for touch first devices. */
  static get hoverCapable(): boolean {
    return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  }

  static get saveData(): boolean {
    const nav = navigator as Navigator & { connection?: NetworkInformationLike };
    return Boolean(nav.connection?.saveData);
  }
}
