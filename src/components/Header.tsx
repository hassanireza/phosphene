import { useEffect, useRef } from "react";
import { ScrollMonitor } from "../core/ScrollMonitor";
import { Ticker } from "../core/Ticker";

/** Fixed wordmark bar with a hairline that fills as you read down the page. */
export function Header() {
  const lineRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const monitor = ScrollMonitor.shared;
    return Ticker.shared.add(() => {
      const line = lineRef.current;
      if (line) line.style.transform = `scaleX(${monitor.progress.toFixed(4)})`;
    });
  }, []);

  return (
    <header className="header">
      <a className="header__mark mono" href="#top" aria-label="Phosphene, back to top">
        <span className="header__dot" aria-hidden="true" />
        Phosphene
      </a>
      <nav className="header__nav mono" aria-label="Sections">
        <a href="#reel">Reel</a>
        <a href="#colophon">Colophon</a>
      </nav>
      <span className="header__line" ref={lineRef} aria-hidden="true" />
    </header>
  );
}
