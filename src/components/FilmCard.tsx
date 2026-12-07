import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Env } from "../core/Env";
import type { Film } from "../domain/Film";
import { FlipAnimator } from "../engine/FlipAnimator";
import type { PreviewScheduler } from "../engine/PreviewScheduler";
import { useApp } from "../state/AppContext";
import { Icon } from "./Icon";

interface FilmCardProps {
  film: Film;
  x: number;
  y: number;
  width: number;
  height: number;
  hidden: boolean;
  scheduler: PreviewScheduler;
}

/**
 * One masonry tile. The poster is cropped to the tile shape; a silent preview
 * plays on hover (mouse) or while the tile is mostly on screen (touch).
 * Tapping morphs the tile into the theater frame.
 */
export function FilmCard({ film, x, y, width, height, hidden, scheduler }: FilmCardProps) {
  const { theater } = useApp();
  const btnRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [armed, setArmed] = useState(false);
  const [active, setActive] = useState(false);
  const [live, setLive] = useState(false);
  const [broken, setBroken] = useState(false);
  const [seen, setSeen] = useState(false);

  // Reveal once, the first time the tile scrolls into view.
  useEffect(() => {
    const el = btnRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Touch screens: the scheduler picks which tiles may play.
  useEffect(() => {
    const el = btnRef.current;
    if (!el || Env.hoverCapable || Env.reducedMotion || Env.saveData || broken) return;
    return scheduler.register({
      el,
      setActive: (on) => {
        if (on) setArmed(true);
        setActive(on);
      },
    });
  }, [scheduler, broken]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active) v.play().catch(() => undefined);
    else {
      v.pause();
      setLive(false);
    }
  }, [active, armed]);

  const hoverOn = () => {
    if (!Env.hoverCapable || Env.reducedMotion || Env.saveData || broken) return;
    setArmed(true);
    setActive(true);
  };
  const hoverOff = () => {
    if (Env.hoverCapable) setActive(false);
  };

  const style: CSSProperties = {
    width,
    height,
    transform: `translate3d(${x}px, ${y}px, 0)`,
  };

  return (
    <div className="tile" style={style} data-hidden={hidden || undefined} data-seen={seen || undefined}>
      <button
        ref={btnRef}
        type="button"
        className="tile__btn"
        data-film-id={film.id}
        tabIndex={hidden ? -1 : 0}
        aria-hidden={hidden || undefined}
        aria-label={`Open ${film.fullTitle}, ${film.languageLabel}, ${film.duration}`}
        onPointerEnter={hoverOn}
        onPointerLeave={hoverOff}
        onFocus={hoverOn}
        onBlur={hoverOff}
        onClick={() => btnRef.current && theater.open(film.id, FlipAnimator.box(btnRef.current))}
      >
        <img
          className="tile__img"
          src={film.posterUrl}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          style={{ objectPosition: `${film.focus}% 50%` }}
        />
        {armed && !broken && (
          <video
            ref={videoRef}
            className="tile__video"
            data-live={live || undefined}
            src={film.previewUrl}
            muted
            loop
            playsInline
            preload="none"
            style={{ objectPosition: `${film.focus}% 50%` }}
            onPlaying={() => setLive(true)}
            onError={() => setBroken(true)}
          />
        )}
        <span className="tile__split tile__split--a" aria-hidden="true" />
        <span className="tile__split tile__split--b" aria-hidden="true" />
        <span className="tile__shade" aria-hidden="true" />
        <span className="tile__num mono">{film.number}</span>
        <span className="tile__lang mono">{film.languageLabel}</span>
        <span className="tile__play" aria-hidden="true">
          <Icon name="play" size={18} />
        </span>
        <span className="tile__caption">
          <span className="tile__title">{film.title}</span>
          <span className="tile__meta mono">{film.duration}</span>
        </span>
      </button>
    </div>
  );
}
