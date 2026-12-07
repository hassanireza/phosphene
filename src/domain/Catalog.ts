import { Env } from "../core/Env";
import { Film } from "./Film";
import type { FilmData } from "./Film";

export type LanguageFilter = "all" | string;

export class Catalog {
  readonly films: readonly Film[];
  private readonly byId: Map<string, Film>;

  constructor(films: Film[]) {
    this.films = films;
    this.byId = new Map(films.map((f) => [f.id, f]));
  }

  static async load(): Promise<Catalog> {
    const res = await fetch(Env.asset("data/films.json"));
    if (!res.ok) throw new Error(`Could not load films (${res.status})`);
    const json = (await res.json()) as { films: FilmData[] };
    return new Catalog(json.films.map((d, i) => new Film(d, i)));
  }

  get size(): number {
    return this.films.length;
  }

  find(id: string | null): Film | null {
    return id ? (this.byId.get(id) ?? null) : null;
  }

  /** Distinct languages in catalog order, with counts. */
  languages(): { id: string; label: string; count: number }[] {
    const seen = new Map<string, { id: string; label: string; count: number }>();
    for (const f of this.films) {
      const entry = seen.get(f.language) ?? { id: f.language, label: f.languageLabel, count: 0 };
      entry.count += 1;
      seen.set(f.language, entry);
    }
    return [...seen.values()].sort((a, b) => b.count - a.count);
  }

  filter(language: LanguageFilter): Film[] {
    return language === "all" ? [...this.films] : this.films.filter((f) => f.language === language);
  }

  /** The film `dir` steps away, wrapping around the ends. */
  neighbor(id: string, dir: -1 | 1): Film {
    const i = this.films.findIndex((f) => f.id === id);
    const n = this.films.length;
    return this.films[(((i < 0 ? 0 : i) + dir) % n + n) % n];
  }
}
