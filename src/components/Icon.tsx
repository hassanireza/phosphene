import type { ReactElement, SVGProps } from "react";

export type IconName =
  | "play" | "pause" | "close" | "prev" | "next" | "volume" | "mute" | "expand" | "collapse"
  | "loop" | "code" | "film" | "copy" | "check" | "download" | "arrowDown" | "arrowUpRight"
  | "github" | "wrap" | "rewind" | "forward";

interface Glyph {
  /** Solid glyphs are filled, the rest are 1.5px outlines on a 24px grid. */
  solid?: boolean;
  node: ReactElement;
}

const GLYPHS: Record<IconName, Glyph> = {
  play: { solid: true, node: <path d="M8 5.2v13.6a.6.6 0 0 0 .92.5l10.6-6.8a.6.6 0 0 0 0-1L8.92 4.7A.6.6 0 0 0 8 5.2Z" /> },
  pause: { solid: true, node: <><rect x="6.5" y="5" width="3.6" height="14" rx=".8" /><rect x="13.9" y="5" width="3.6" height="14" rx=".8" /></> },
  close: { node: <path d="M6 6l12 12M18 6L6 18" /> },
  prev: { node: <path d="M15 5l-7 7 7 7" /> },
  next: { node: <path d="M9 5l7 7-7 7" /> },
  volume: { node: <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> },
  mute: { node: <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM16 9.5l5 5M21 9.5l-5 5" /> },
  expand: { node: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /> },
  collapse: { node: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> },
  loop: { node: <path d="M17 3l3 3-3 3M20 6H8a4 4 0 0 0-4 4v1M7 21l-3-3 3-3M4 18h12a4 4 0 0 0 4-4v-1" /> },
  code: { node: <path d="M8.5 7l-5 5 5 5M15.5 7l5 5-5 5" /> },
  film: { node: <><rect x="3.5" y="4.5" width="17" height="15" rx="1.5" /><path d="M8 4.5v15M16 4.5v15M3.5 9.5H8M3.5 14.5H8M16 9.5h4.5M16 14.5h4.5" /></> },
  copy: { node: <><rect x="8.5" y="8.5" width="11" height="11" rx="1.5" /><path d="M15.5 8.5v-3A1.5 1.5 0 0 0 14 4H6a1.5 1.5 0 0 0-1.5 1.5V14A1.5 1.5 0 0 0 6 15.5h2.5" /></> },
  check: { node: <path d="M5 12.5l4.5 4.5L19 7.5" /> },
  download: { node: <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" /> },
  arrowDown: { node: <path d="M12 4.5v15M6.5 14l5.5 5.5 5.5-5.5" /> },
  arrowUpRight: { node: <path d="M7 17L17 7M8.5 7H17v8.5" /> },
  github: {
    solid: true,
    node: <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />,
  },
  wrap: { node: <path d="M4 6h16M4 12h12a3 3 0 0 1 0 6h-3M15 16l-2 2 2 2M4 18h5" /> },
  rewind: { node: <path d="M11 6l-6 6 6 6M18 6l-6 6 6 6" /> },
  forward: { node: <path d="M6 6l6 6-6 6M13 6l6 6-6 6" /> },
};

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: number;
}

/** One consistent icon family: 24px grid, 1.5px round strokes, a few solid marks. */
export function Icon({ name, size = 22, ...rest }: IconProps) {
  const glyph = GLYPHS[name];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={glyph.solid ? "currentColor" : "none"}
      stroke={glyph.solid ? "none" : "currentColor"}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {glyph.node}
    </svg>
  );
}
