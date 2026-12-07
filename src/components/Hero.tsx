import { useEffect, useRef, useState } from "react";
import { MathUtil } from "../core/math";
import { HeroRenderer } from "../engine/HeroRenderer";
import { ScrambleText } from "../engine/ScrambleText";
import { useApp } from "../state/AppContext";
import { GlitchWord } from "./GlitchWord";
import { Icon } from "./Icon";

/**
 * Landing hero: a WebGL2 mesh fabric under one light, a title that splits
 * into spectral copies, and the definition of the word as an editorial block.
 */
export function Hero() {
  const { catalog } = useApp();
  const hostRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const renderer = new HeroRenderer(canvas, host);
    if (!renderer.start()) {
      setFallback(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => renderer.setVisible(entry.isIntersecting), { threshold: 0 });
    io.observe(host);
    return () => {
      io.disconnect();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (!labelRef.current) return;
    const scramble = new ScrambleText(labelRef.current);
    scramble.run("Code, drawn in light", 1.1, 0.5);
    return () => scramble.cancel();
  }, []);

  return (
    <section className="hero" id="top" ref={hostRef}>
      <canvas className="hero__canvas" ref={canvasRef} aria-hidden="true" data-fallback={fallback} />
      <div className="hero__veil" aria-hidden="true" />

      <div className="hero__meta mono">
        <span>Vol. 01</span>
        <span ref={labelRef}>Code, drawn in light</span>
      </div>

      <h1 className="hero__title" aria-label="Phosphene">
        <span className="hero__line hero__line--a" aria-hidden="true">
          <GlitchWord text="Phos" />
        </span>
        <span className="hero__line hero__line--b" aria-hidden="true">
          <GlitchWord text="phene" className="gw--outline" />
        </span>
      </h1>

      <div className="hero__body">
        <p className="hero__def">
          <span className="mono hero__word">phos·phene</span>
          <em>The light you see with your eyes closed.</em>
        </p>
        <p className="hero__copy">
          Films with no camera and no footage. Every frame is written in Python or JavaScript. Watch the render, then read the code.
        </p>
        <a className="hero__cta mono" href="#reel">
          <span>Enter the reel</span>
          <Icon name="arrowDown" size={18} />
        </a>
      </div>

      <div className="hero__foot mono" aria-hidden="true">
        <span>{MathUtil.pad2(catalog.size)} films</span>
        <span className="hero__rule" />
        <span>Scroll</span>
      </div>
    </section>
  );
}
