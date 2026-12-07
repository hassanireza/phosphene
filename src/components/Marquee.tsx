const ITEMS = ["Python", "NumPy", "Canvas", "WebGL", "GLSL", "FFmpeg", "Pillow", "OpenCV", "SciPy", "JavaScript", "Playwright", "Synthesis"];

/** An endless strip of the tools behind the films. Two copies loop seamlessly. */
export function Marquee() {
  const row = (hidden: boolean) => (
    <ul className="marquee__row" aria-hidden={hidden || undefined}>
      {ITEMS.map((item, i) => (
        <li key={item} className={i % 3 === 1 ? "marquee__item marquee__item--serif" : "marquee__item mono"}>
          {item}
          <span className="marquee__sep" aria-hidden="true">+</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee" role="presentation">
      <div className="marquee__track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
