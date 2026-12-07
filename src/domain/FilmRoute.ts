const PREFIX = "#/film/";

/**
 * Hash routing for the one open film. Opening pushes a history entry so the
 * phone's back gesture closes the theater; stepping between films replaces
 * the entry so back never wades through every film you swiped past.
 */
export class FilmRoute {
  /** True when this session pushed an entry that back can pop. */
  private pushed = false;

  static idFromHash(hash: string = window.location.hash): string | null {
    if (!hash.startsWith(PREFIX)) return null;
    const id = decodeURIComponent(hash.slice(PREFIX.length));
    return /^[\w-]+$/.test(id) ? id : null;
  }

  get current(): string | null {
    return FilmRoute.idFromHash();
  }

  get canGoBack(): boolean {
    return this.pushed;
  }

  push(id: string): void {
    if (this.current === id) return;
    window.history.pushState({ film: id }, "", `${PREFIX}${id}`);
    this.pushed = true;
  }

  replace(id: string): void {
    window.history.replaceState({ film: id }, "", `${PREFIX}${id}`);
  }

  back(): void {
    this.pushed = false;
    window.history.back();
  }

  clear(): void {
    this.pushed = false;
    const url = window.location.pathname + window.location.search;
    window.history.replaceState(null, "", url);
  }

  /** Call when the browser pops history so `canGoBack` stays truthful. */
  noteExternalNavigation(): void {
    this.pushed = this.current !== null && this.pushed;
  }
}
