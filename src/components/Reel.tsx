import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MathUtil } from "../core/math";
import { PreviewScheduler } from "../engine/PreviewScheduler";
import { MasonryLayout } from "../layout/MasonryLayout";
import { useApp } from "../state/AppContext";
import { FilmCard } from "./FilmCard";

/** The masonry wall plus a sticky language filter. */
export function Reel() {
  const { catalog } = useApp();
  const [filter, setFilter] = useState<string>("all");
  const [width, setWidth] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);
  const scheduler = useMemo(() => new PreviewScheduler(2, 0.6), []);

  useEffect(() => () => scheduler.dispose(), [scheduler]);

  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visible = useMemo(() => catalog.filter(filter), [catalog, filter]);
  const layout = useMemo(
    () => (width > 0 ? MasonryLayout.compute(visible.map((f) => ({ id: f.id, ratio: f.tileRatio })), width) : null),
    [visible, width],
  );
  const languages = useMemo(() => catalog.languages(), [catalog]);
  const lastPlacement = useRef(new Map<string, { x: number; y: number; width: number; height: number }>());

  return (
    <section className="reel" id="reel" aria-labelledby="reel-title">
      <p className="reel__eyebrow mono" aria-hidden="true">
        Selected renders / {MathUtil.pad2(catalog.size)} films
      </p>
      <div className="reel__head">
        <h2 className="reel__title" id="reel-title">
          The <em>Reel</em>
        </h2>
        <p className="reel__count mono" aria-live="polite">
          {MathUtil.pad2(visible.length)} / {MathUtil.pad2(catalog.size)}
        </p>
      </div>

      <div className="reel__filters" role="group" aria-label="Filter by language">
        <button type="button" className="chip mono" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
          All
        </button>
        {languages.map((l) => (
          <button
            key={l.id}
            type="button"
            className="chip mono"
            aria-pressed={filter === l.id}
            onClick={() => setFilter(l.id)}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="masonry" ref={gridRef} style={{ height: layout ? layout.height : undefined }}>
        {layout &&
          catalog.films.map((film) => {
            const placed = layout.placements.get(film.id);
            if (placed) lastPlacement.current.set(film.id, placed);
            const p = placed ?? lastPlacement.current.get(film.id) ?? { x: 0, y: 0, width: 0, height: 0 };
            return (
              <FilmCard
                key={film.id}
                film={film}
                x={p.x}
                y={p.y}
                width={p.width}
                height={p.height}
                hidden={!placed}
                scheduler={scheduler}
              />
            );
          })}
      </div>

      <p className="reel__hint mono">Tap a film to open the render and its source.</p>
    </section>
  );
}
