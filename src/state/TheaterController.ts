import { Store } from "../core/Emitter";
import type { Catalog } from "../domain/Catalog";
import { FilmRoute } from "../domain/FilmRoute";
import type { Box } from "../engine/FlipAnimator";
import { GlitchField } from "../engine/GlitchField";

export type TheaterPhase = "closed" | "open" | "closing";

export interface TheaterState {
  readonly phase: TheaterPhase;
  readonly filmId: string | null;
  /** -1 previous, 1 next, 0 opened directly. Drives the enter animation. */
  readonly direction: -1 | 0 | 1;
  /** Where the opening tile sat, for the morph. Null when deep linked. */
  readonly origin: Box | null;
}

const CLOSED: TheaterState = { phase: "closed", filmId: null, direction: 0, origin: null };

/**
 * Owns which film is open and keeps it in step with browser history.
 * The component that draws the theater reports back through `finishClose`
 * once its exit animation has played.
 */
export class TheaterController extends Store<TheaterState> {
  private readonly catalog: Catalog;
  private readonly route = new FilmRoute();

  constructor(catalog: Catalog) {
    super(CLOSED);
    this.catalog = catalog;
    window.addEventListener("popstate", this.onPop);
    const initial = FilmRoute.idFromHash();
    if (initial && catalog.find(initial)) {
      this.setState({ phase: "open", filmId: initial, direction: 0, origin: null });
    }
  }

  dispose(): void {
    window.removeEventListener("popstate", this.onPop);
  }

  open(id: string, origin: Box | null): void {
    if (!this.catalog.find(id)) return;
    GlitchField.shared.kick(0.9);
    this.route.push(id);
    this.setState({ phase: "open", filmId: id, direction: 0, origin });
  }

  /** Move to the previous or next film, wrapping around. */
  step(dir: -1 | 1): void {
    const { filmId, phase } = this.state;
    if (phase !== "open" || !filmId) return;
    this.goTo(this.catalog.neighbor(filmId, dir).id, dir);
  }

  goTo(id: string, dir: -1 | 0 | 1 = 0): void {
    if (this.state.phase !== "open" || id === this.state.filmId) return;
    GlitchField.shared.kick(0.7);
    this.route.replace(id);
    this.setState({ filmId: id, direction: dir, origin: null });
  }

  /** Ask for the theater to close. Uses history so the back button stays honest. */
  close(): void {
    if (this.state.phase !== "open") return;
    if (this.route.canGoBack) {
      this.route.back();
    } else {
      this.route.clear();
      this.setState({ phase: "closing" });
    }
  }

  finishClose(): void {
    this.setState(CLOSED);
  }

  private readonly onPop = (): void => {
    this.route.noteExternalNavigation();
    const id = FilmRoute.idFromHash();
    const { phase, filmId } = this.state;
    if (id && this.catalog.find(id)) {
      if (phase === "closed") this.setState({ phase: "open", filmId: id, direction: 0, origin: null });
      else if (id !== filmId) this.setState({ phase: "open", filmId: id, direction: 0, origin: null });
    } else if (phase === "open") {
      this.setState({ phase: "closing" });
    }
  };
}
