import { useEffect, useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { MathUtil } from "../../core/math";
import { Ticker } from "../../core/Ticker";
import type { PlayerController } from "../../player/PlayerController";
import { useStore } from "../../core/useStore";

interface ScrubberProps {
  controller: PlayerController;
}

/** Seek bar. Fill and thumb follow the live playhead every frame without re-rendering React. */
export function Scrubber({ controller }: ScrubberProps) {
  const state = useStore(controller);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  useEffect(() => {
    return Ticker.shared.add(() => {
      const track = trackRef.current;
      const { duration } = controller.getState();
      if (!track || !duration) return;
      track.style.setProperty("--p", MathUtil.clamp(controller.liveTime / duration).toFixed(5));
    });
  }, [controller]);

  const fractionAt = (e: PointerEvent): number => {
    const r = trackRef.current?.getBoundingClientRect();
    return r ? MathUtil.clamp((e.clientX - r.left) / r.width) : 0;
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    controller.beginScrub();
    controller.scrubTo(fractionAt(e));
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) controller.scrubTo(fractionAt(e));
  };
  const onUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    controller.endScrub();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Home") controller.seekTo(0);
    else if (e.key === "End") controller.seekTo(state.duration);
    else return;
    e.preventDefault();
  };

  const buffered = state.duration ? (state.buffered / state.duration) * 100 : 0;

  return (
    <div
      className="scrub"
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(state.duration)}
      aria-valuenow={Math.round(state.time)}
      aria-valuetext={`${MathUtil.clock(state.time)} of ${MathUtil.clock(state.duration)}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={onKey}
      data-no-gesture
    >
      <div className="scrub__track" ref={trackRef}>
        <div className="scrub__buffer" style={{ width: `${buffered}%` }} />
        <div className="scrub__fill" />
        <span className="scrub__thumb" />
      </div>
    </div>
  );
}
