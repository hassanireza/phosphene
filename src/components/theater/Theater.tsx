import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStore } from "../../core/useStore";
import { FlipAnimator } from "../../engine/FlipAnimator";
import { GlitchField } from "../../engine/GlitchField";
import type { PlayerController } from "../../player/PlayerController";
import { useApp } from "../../state/AppContext";
import { Icon } from "../Icon";
import { CodePanel } from "./CodePanel";
import { FilmInfo } from "./FilmInfo";
import { NavRail } from "./NavRail";
import { VideoPlayer } from "./VideoPlayer";

/**
 * The full screen viewing room. Opens by morphing the tapped tile into the
 * video frame, closes by morphing back to wherever that film sits in the wall.
 * Mobile: video pinned on top, info and code scroll beneath it.
 * Desktop: video and info on the left, a full height editor on the right.
 */
export function Theater() {
  const { catalog, theater } = useApp();
  const state = useStore(theater);
  const film = catalog.find(state.filmId);
  if (state.phase === "closed" || !film) return null;
  return <TheaterView />;
}

function TheaterView() {
  const { catalog, theater } = useApp();
  const state = useStore(theater);
  const film = catalog.find(state.filmId);
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLDivElement>(null);
  const frameEl = useRef<HTMLDivElement | null>(null);
  const player = useRef<PlayerController | null>(null);
  const [entered, setEntered] = useState(false);
  const [glitching, setGlitching] = useState(false);
  const stepping = useRef(false);
  const firstFilm = useRef(true);

  const setFrame = useCallback((el: HTMLDivElement | null) => {
    frameEl.current = el;
  }, []);
  const setPlayer = useCallback((c: PlayerController | null) => {
    player.current = c;
  }, []);

  // Lock the page behind the theater and take focus.
  useEffect(() => {
    const html = document.documentElement;
    const app = document.getElementById("app");
    html.classList.add("has-theater");
    app?.setAttribute("inert", "");
    const previous = document.activeElement as HTMLElement | null;
    rootRef.current?.focus({ preventScroll: true });
    return () => {
      html.classList.remove("has-theater");
      app?.removeAttribute("inert");
      previous?.focus?.({ preventScroll: true });
    };
  }, []);

  // Opening morph, once, for the film that was tapped.
  useLayoutEffect(() => {
    const frame = frameEl.current;
    if (!frame || !firstFilm.current) return;
    firstFilm.current = false;
    const run = async () => {
      if (state.origin) await FlipAnimator.play(frame, state.origin, FlipAnimator.box(frame), false);
      else await FlipAnimator.fade(frame, false);
      setEntered(true);
    };
    void run();
  }, []);

  // Closing morph: back into the tile that now represents the open film.
  useEffect(() => {
    if (state.phase !== "closing" || !film) return;
    let off = false;
    player.current?.pause();
    setEntered(false);
    scrollRef.current?.scrollTo({ top: 0 });
    const run = async () => {
      const frame = frameEl.current;
      if (frame) {
        const tile = document.querySelector<HTMLElement>(`[data-film-id="${film.id}"]`);
        let target = tile ? FlipAnimator.box(tile) : null;
        if (tile && target && (target.y + target.height < 0 || target.y > window.innerHeight)) {
          tile.scrollIntoView({ block: "center", behavior: "instant" });
          target = FlipAnimator.box(tile);
        }
        if (target && target.width > 0) await FlipAnimator.play(frame, target, FlipAnimator.box(frame), true);
        else await FlipAnimator.fade(frame, true);
      }
      if (!off) theater.finishClose();
    };
    void run();
    return () => {
      off = true;
    };
  }, [state.phase, film, theater]);

  const step = useCallback(
    (dir: -1 | 1) => {
      if (stepping.current || state.phase !== "open") return;
      stepping.current = true;
      setGlitching(true);
      GlitchField.shared.kick(0.8);
      window.setTimeout(() => {
        theater.step(dir);
        scrollRef.current?.scrollTo({ top: 0 });
        window.setTimeout(() => {
          setGlitching(false);
          stepping.current = false;
        }, 260);
      }, 170);
    },
    [theater, state.phase],
  );

  const pick = useCallback(
    (id: string) => {
      const from = catalog.find(state.filmId);
      const to = catalog.find(id);
      if (!from || !to || from.id === to.id) return;
      GlitchField.shared.kick(0.8);
      theater.goTo(id, to.index > from.index ? 1 : -1);
      scrollRef.current?.scrollTo({ top: 0 });
    },
    [catalog, theater, state.filmId],
  );

  // Keyboard: the whole room is operable without a pointer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest(".monaco-editor, input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
      const p = player.current;
      switch (e.key) {
        case "Escape":
          theater.close();
          break;
        case " ":
        case "k":
          if (t?.tagName === "BUTTON" || t?.tagName === "A") return;
          p?.toggle();
          break;
        case "ArrowLeft":
          e.shiftKey ? step(-1) : p?.seekBy(-5);
          break;
        case "ArrowRight":
          e.shiftKey ? step(1) : p?.seekBy(5);
          break;
        case "[":
          step(-1);
          break;
        case "]":
          step(1);
          break;
        case ",":
          p?.stepFrame(-1);
          break;
        case ".":
          p?.stepFrame(1);
          break;
        case "m":
          p?.toggleMute();
          break;
        case "l":
          p?.toggleLoop();
          break;
        case "f":
          void p?.toggleFullscreen();
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [theater, step]);

  if (!film) return null;

  return (
    <div
      ref={rootRef}
      className="theater"
      role="dialog"
      aria-modal="true"
      aria-label={film.fullTitle}
      tabIndex={-1}
      data-phase={state.phase}
      data-entered={entered}
      data-dir={state.direction}
    >
      <div className="theater__veil" />

      <header className="theater__bar">
        <button type="button" className="pbtn pbtn--lg" aria-label="Close" onClick={() => theater.close()}>
          <Icon name="close" size={22} />
        </button>
        <p className="theater__count mono" aria-live="polite">
          {film.number} <span>/ {String(catalog.size).padStart(2, "0")}</span>
        </p>
        <div className="theater__seg" role="group" aria-label="Jump to">
          <button type="button" className="seg mono" onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })}>
            <Icon name="film" size={16} /> Film
          </button>
          <button type="button" className="seg mono" onClick={() => codeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            <Icon name="code" size={16} /> Code
          </button>
        </div>
        <div className="theater__nav">
          <button type="button" className="pbtn pbtn--lg" aria-label="Previous film" onClick={() => step(-1)}>
            <Icon name="prev" size={22} />
          </button>
          <button type="button" className="pbtn pbtn--lg" aria-label="Next film" onClick={() => step(1)}>
            <Icon name="next" size={22} />
          </button>
        </div>
      </header>

      <div className="theater__scroll" ref={scrollRef}>
        <div className="theater__grid" data-glitch={glitching}>
          <div className="theater__stage" key={film.id}>
            <VideoPlayer film={film} entered={entered} onStep={step} frameRef={setFrame} controllerRef={setPlayer} />
          </div>
          <div className="theater__info" key={`i-${film.id}`}>
            <FilmInfo film={film} />
          </div>
          <div className="theater__code" ref={codeRef}>
            <CodePanel film={film} />
          </div>
          <div className="theater__rail">
            <NavRail catalog={catalog} currentId={film.id} onPick={pick} />
          </div>
        </div>
      </div>
    </div>
  );
}
