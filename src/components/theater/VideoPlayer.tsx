import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useStore } from "../../core/useStore";
import type { Film } from "../../domain/Film";
import { FrameGestures } from "../../player/FrameGestures";
import { PlayerController } from "../../player/PlayerController";
import { Icon } from "../Icon";
import { Scrubber } from "./Scrubber";
import { TimeLabel } from "./TimeLabel";

interface VideoPlayerProps {
  film: Film;
  /** True once the open morph has finished; chrome stays hidden until then. */
  entered: boolean;
  onStep: (dir: -1 | 1) => void;
  frameRef: (el: HTMLDivElement | null) => void;
  controllerRef: (c: PlayerController | null) => void;
}

const IDLE_MS = 2800;

/**
 * The frame, the video and a custom control surface built for thumbs:
 * tap to play, double tap either side to skip five seconds, flick sideways to
 * change film, and a tall scrub bar with a generous hit area.
 */
export function VideoPlayer({ film, entered, onStep, frameRef, controllerRef }: VideoPlayerProps) {
  const controller = useMemo(() => new PlayerController(film.fps), [film.fps, film.id]);
  const state = useStore(controller);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [idle, setIdle] = useState(false);
  const [flash, setFlash] = useState<"left" | "right" | null>(null);
  const idleTimer = useRef(0);
  const flashTimer = useRef(0);
  const stepRef = useRef(onStep);
  stepRef.current = onStep;

  const setHost = useCallback(
    (el: HTMLDivElement | null) => {
      hostRef.current = el;
      frameRef(el);
    },
    [frameRef],
  );

  const wake = useCallback(() => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), IDLE_MS);
  }, []);

  useEffect(() => {
    controllerRef(controller);
    return () => controllerRef(null);
  }, [controller, controllerRef]);

  useEffect(() => {
    const video = videoRef.current;
    const host = hostRef.current;
    if (!video || !host) return;
    controller.attach(video, host);
    const gestures = new FrameGestures(host, {
      onTap: () => {
        controller.toggle();
        wake();
      },
      onDoubleTap: (side) => {
        if (side === "center") return;
        controller.seekBy(side === "left" ? -5 : 5);
        setFlash(side);
        window.clearTimeout(flashTimer.current);
        flashTimer.current = window.setTimeout(() => setFlash(null), 520);
        wake();
      },
      onSwipe: (dir) => stepRef.current(dir),
    });
    return () => {
      gestures.dispose();
      controller.detach();
      window.clearTimeout(idleTimer.current);
      window.clearTimeout(flashTimer.current);
    };
  }, [controller, wake]);

  // Start playing as soon as the morph has landed.
  useEffect(() => {
    if (entered) {
      controller.play();
      wake();
    }
  }, [entered, controller, wake]);

  const showChrome = entered && (!idle || !state.playing);
  const style = { "--ar": film.aspect } as CSSProperties;

  return (
    <div
      className="player"
      ref={setHost}
      style={style}
      data-chrome={showChrome}
      data-playing={state.playing}
      data-fullscreen={state.fullscreen}
      onPointerMove={wake}
    >
      <video
        ref={videoRef}
        className="player__video"
        src={film.videoUrl}
        poster={film.posterUrl}
        playsInline
        preload="auto"
        loop={state.loop}
        aria-label={film.fullTitle}
      />
      <div className="player__scan" aria-hidden="true" />

      {state.failed && (
        <div className="player__fail mono" role="status">
          <Icon name="film" size={26} />
          <span>This render is not online yet.</span>
        </div>
      )}

      {flash && (
        <div className={`player__skip player__skip--${flash}`} aria-hidden="true">
          <Icon name={flash === "left" ? "rewind" : "forward"} size={30} />
          <span className="mono">5s</span>
        </div>
      )}

      <button
        type="button"
        className="player__center"
        data-no-gesture
        aria-label={state.playing ? "Pause" : "Play"}
        onClick={() => {
          controller.toggle();
          wake();
        }}
      >
        <Icon name={state.playing ? "pause" : "play"} size={30} />
      </button>

      <div className="player__bar" data-no-gesture>
        <Scrubber controller={controller} />
        <div className="player__row">
          <button type="button" className="pbtn" aria-label={state.playing ? "Pause" : "Play"} onClick={() => controller.toggle()}>
            <Icon name={state.playing ? "pause" : "play"} size={20} />
          </button>
          <TimeLabel controller={controller} />
          <span className="player__spacer" />
          <button type="button" className="pbtn pbtn--text mono" aria-label={`Speed ${state.rate}x`} onClick={() => controller.cycleRate()}>
            {state.rate}x
          </button>
          <button type="button" className="pbtn" aria-label="Loop" aria-pressed={state.loop} onClick={() => controller.toggleLoop()}>
            <Icon name="loop" size={20} />
          </button>
          <button type="button" className="pbtn" aria-label={state.muted ? "Unmute" : "Mute"} onClick={() => controller.toggleMute()}>
            <Icon name={state.muted ? "mute" : "volume"} size={20} />
          </button>
          <button type="button" className="pbtn" aria-label={state.fullscreen ? "Exit fullscreen" : "Fullscreen"} onClick={() => void controller.toggleFullscreen()}>
            <Icon name={state.fullscreen ? "collapse" : "expand"} size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
