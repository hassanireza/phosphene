import { useEffect, useRef } from "react";
import type { Catalog } from "../../domain/Catalog";

interface NavRailProps {
  catalog: Catalog;
  currentId: string;
  onPick: (id: string) => void;
}

/** A horizontal strip of every film so you can hop anywhere without closing. */
export function NavRail({ catalog, currentId, onPick }: NavRailProps) {
  const railRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const rail = railRef.current;
    const active = rail?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!rail || !active) return;
    rail.scrollTo({ left: active.offsetLeft - rail.clientWidth / 2 + active.clientWidth / 2, behavior: "smooth" });
  }, [currentId]);

  return (
    <nav className="rail" aria-label="All films">
      <p className="rail__label mono">All films</p>
      <ul className="rail__list" ref={railRef}>
        {catalog.films.map((f) => (
          <li key={f.id}>
            <button
              type="button"
              className="rail__item"
              aria-current={f.id === currentId ? "true" : undefined}
              aria-label={`${f.number}, ${f.fullTitle}`}
              onClick={() => onPick(f.id)}
            >
              <img src={f.posterUrl} alt="" loading="lazy" decoding="async" draggable={false} />
              <span className="rail__num mono">{f.number}</span>
              <span className="rail__name">{f.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
