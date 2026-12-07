import { Env } from "../core/Env";
import { MathUtil } from "../core/math";

export type Tile = "wide" | "square" | "portrait" | "tall";

export interface FilmCode {
  src: string;
  filename: string;
  language: string;
}

export interface FilmSpec {
  label: string;
  value: string;
}

/** Shape of one entry in public/data/films.json. */
export interface FilmData {
  id: string;
  title: string;
  subtitle: string;
  year: number;
  blurb: string;
  duration: string;
  width: number;
  height: number;
  fps: number;
  /** Masonry tile shape. Tiles crop the poster; the theater never does. */
  tile: Tile;
  /** Horizontal focal point of the tile crop, 0 to 100. */
  focus: number;
  tags: string[];
  specs: FilmSpec[];
  run: string;
  poster: string;
  video: string;
  preview?: string;
  code: FilmCode;
}

const TILE_RATIO: Record<Tile, number> = {
  wide: 1.6,
  square: 1,
  portrait: 0.8,
  tall: 0.62,
};

const LANGUAGE_LABEL: Record<string, string> = {
  python: "Python",
  javascript: "JavaScript",
  typescript: "TypeScript",
  html: "HTML",
  glsl: "GLSL",
};

export class Film {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly year: number;
  readonly blurb: string;
  readonly duration: string;
  readonly fps: number;
  readonly tags: readonly string[];
  readonly specs: readonly FilmSpec[];
  readonly run: string;
  readonly code: FilmCode;
  readonly focus: number;
  readonly tile: Tile;
  readonly index: number;
  private readonly data: FilmData;

  constructor(data: FilmData, index: number) {
    this.data = data;
    this.id = data.id;
    this.title = data.title;
    this.subtitle = data.subtitle;
    this.year = data.year;
    this.blurb = data.blurb;
    this.duration = data.duration;
    this.fps = data.fps || 30;
    this.tags = data.tags;
    this.specs = data.specs;
    this.run = data.run;
    this.code = data.code;
    this.focus = data.focus;
    this.tile = data.tile;
    this.index = index;
  }

  /** "01", "02" ... */
  get number(): string {
    return MathUtil.pad2(this.index + 1);
  }

  /** Native aspect ratio of the video (width / height). */
  get aspect(): number {
    return this.data.width / this.data.height;
  }

  /** Aspect ratio of the masonry tile (width / height). */
  get tileRatio(): number {
    return TILE_RATIO[this.tile];
  }

  get language(): string {
    return this.code.language;
  }

  get languageLabel(): string {
    return LANGUAGE_LABEL[this.code.language] ?? this.code.language;
  }

  get posterUrl(): string {
    return Env.asset(this.data.poster);
  }

  get videoUrl(): string {
    return Env.asset(this.data.video);
  }

  get previewUrl(): string {
    return Env.asset(this.data.preview ?? this.data.video);
  }

  get codeUrl(): string {
    return Env.asset(this.code.src);
  }

  /** "Noctiluca: The Dive" for display where one line is wanted. */
  get fullTitle(): string {
    return this.subtitle ? `${this.title}: ${this.subtitle}` : this.title;
  }
}
