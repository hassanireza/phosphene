export interface MasonryItem {
  id: string;
  /** width / height of the tile */
  ratio: number;
}

export interface Placement {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MasonryResult {
  placements: Map<string, Placement>;
  columns: number;
  height: number;
}

/**
 * Pure column packing: each tile goes to the shortest column, so mixed tile
 * ratios interlock like a Tumblr dashboard. Heights come from ratios alone,
 * which means the layout is known before any image has loaded (no reflow jank).
 */
export class MasonryLayout {
  private constructor() {}

  static columnsFor(width: number): number {
    if (width < 640) return 2;
    if (width < 980) return 3;
    return 4;
  }

  static gapFor(width: number): number {
    return width < 640 ? 6 : width < 980 ? 10 : 14;
  }

  static compute(items: readonly MasonryItem[], width: number): MasonryResult {
    const columns = MasonryLayout.columnsFor(width);
    const gap = MasonryLayout.gapFor(width);
    const colWidth = (width - gap * (columns - 1)) / columns;
    const heights = new Array<number>(columns).fill(0);
    const placements = new Map<string, Placement>();

    for (const item of items) {
      let col = 0;
      for (let c = 1; c < columns; c++) if (heights[c] < heights[col] - 0.5) col = c;
      const h = colWidth / item.ratio;
      placements.set(item.id, { x: col * (colWidth + gap), y: heights[col], width: colWidth, height: h });
      heights[col] += h + gap;
    }
    return { placements, columns, height: Math.max(0, Math.max(...heights) - gap) };
  }
}
