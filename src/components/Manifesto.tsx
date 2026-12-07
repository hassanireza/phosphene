import { useEffect, useRef } from "react";
import { MathUtil } from "../core/math";
import { Ticker } from "../core/Ticker";

const LINE = "No camera. No footage. Every frame is a function of time, written in code.";

/** Words ignite one by one as the sentence scrolls through the viewport. */
export function Manifesto() {
  const sectionRef = useRef<HTMLElement>(null);
  const words = LINE.split(" ");

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const spans = Array.from(section.querySelectorAll<HTMLElement>(".manifesto__w"));
    let last = -1;
    return Ticker.shared.add(() => {
      const r = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = MathUtil.clamp((vh * 0.85 - r.top) / (r.height + vh * 0.25));
      const lit = Math.round(p * spans.length);
      if (lit === last) return;
      last = lit;
      spans.forEach((s, i) => s.classList.toggle("is-lit", i < lit));
    });
  }, []);

  return (
    <section className="manifesto" ref={sectionRef} aria-label="About">
      <p className="manifesto__text">
        {words.map((w, i) => (
          <span key={i} className="manifesto__w">
            {w}{" "}
          </span>
        ))}
      </p>
      <p className="manifesto__note mono">Python / JavaScript / GLSL</p>
    </section>
  );
}
