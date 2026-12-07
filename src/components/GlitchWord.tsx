import { useEffect, useRef } from "react";
import { GlitchBinder } from "../engine/GlitchBinder";

interface GlitchWordProps {
  text: string;
  className?: string;
}

/** A word with two spectral copies that split apart as the page glitches. */
export function GlitchWord({ text, className = "" }: GlitchWordProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const binder = new GlitchBinder(ref.current);
    binder.start();
    return () => binder.dispose();
  }, []);

  return (
    <span ref={ref} className={`gw ${className}`} data-text={text}>
      {text}
    </span>
  );
}
