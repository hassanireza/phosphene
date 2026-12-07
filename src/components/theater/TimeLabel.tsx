import { useEffect, useRef } from "react";
import { MathUtil } from "../../core/math";
import { Ticker } from "../../core/Ticker";
import { useStore } from "../../core/useStore";
import type { PlayerController } from "../../player/PlayerController";

export function TimeLabel({ controller }: { controller: PlayerController }) {
  const { duration } = useStore(controller);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let last = "";
    return Ticker.shared.add(() => {
      const text = MathUtil.clock(controller.liveTime);
      if (text !== last && ref.current) {
        last = text;
        ref.current.textContent = text;
      }
    });
  }, [controller]);

  return (
    <span className="time mono">
      <span ref={ref}>0:00</span>
      <span className="time__sep"> / </span>
      <span>{MathUtil.clock(duration)}</span>
    </span>
  );
}
