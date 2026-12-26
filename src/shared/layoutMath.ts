import type { Layout, LayoutMode, Zone } from './types';

/**
 * Every mode is derived from one or two shared split ratios (a "crosshair" for
 * quad, a single divider for vertical/horizontal), so the editor only ever has
 * to manipulate numbers instead of independent rects per zone.
 *
 * - quad: 4 zones [top-left, top-right, bottom-left, bottom-right], both splits used.
 * - vertical: a vertical divider producing 2 zones [left, right]; only splitX used.
 * - horizontal: a horizontal divider producing 2 zones [top, bottom]; only splitY used.
 */
export interface Splits {
  splitX: number;
  splitY: number;
}

const MIN_SPLIT = 0.08;
const MAX_SPLIT = 1 - MIN_SPLIT;

function clamp01(v: number): number {
  return Math.min(MAX_SPLIT, Math.max(MIN_SPLIT, v));
}

export function getSplits(layout: Layout): Splits {
  if (layout.mode === 'vertical') {
    const [left] = layout.zones;
    return { splitX: left.rect.width, splitY: 0.5 };
  }
  if (layout.mode === 'horizontal') {
    const [top] = layout.zones;
    return { splitX: 0.5, splitY: top.rect.height };
  }
  const [tl] = layout.zones;
  return { splitX: tl.rect.width, splitY: tl.rect.height };
}

export function withSplits(layout: Layout, splits: Splits): Layout {
  const splitX = clamp01(splits.splitX);
  const splitY = clamp01(splits.splitY);

  if (layout.mode === 'vertical') {
    const [left, right] = layout.zones;
    return {
      ...layout,
      zones: [
        { ...left, rect: { x: 0, y: 0, width: splitX, height: 1 } },
        { ...right, rect: { x: splitX, y: 0, width: 1 - splitX, height: 1 } }
      ]
    };
  }

  if (layout.mode === 'horizontal') {
    const [top, bottom] = layout.zones;
    return {
      ...layout,
      zones: [
        { ...top, rect: { x: 0, y: 0, width: 1, height: splitY } },
        { ...bottom, rect: { x: 0, y: splitY, width: 1, height: 1 - splitY } }
      ]
    };
  }

  const [tl, tr, bl, br] = layout.zones;
  return {
    ...layout,
    zones: [
      { ...tl, rect: { x: 0, y: 0, width: splitX, height: splitY } },
      { ...tr, rect: { x: splitX, y: 0, width: 1 - splitX, height: splitY } },
      { ...bl, rect: { x: 0, y: splitY, width: splitX, height: 1 - splitY } },
      { ...br, rect: { x: splitX, y: splitY, width: 1 - splitX, height: 1 - splitY } }
    ]
  };
}

export function zoneLabels(mode: LayoutMode): string[] {
  if (mode === 'vertical') return ['Left', 'Right'];
  if (mode === 'horizontal') return ['Top', 'Bottom'];
  return ['Top Left', 'Top Right', 'Bottom Left', 'Bottom Right'];
}

/** Fresh, unassigned zones for a mode, always starting at an even 50/50 split. */
export function createZonesForMode(mode: LayoutMode): Zone[] {
  if (mode === 'vertical') {
    return [
      { id: crypto.randomUUID(), rect: { x: 0, y: 0, width: 0.5, height: 1 }, assignment: null },
      { id: crypto.randomUUID(), rect: { x: 0.5, y: 0, width: 0.5, height: 1 }, assignment: null }
    ];
  }
  if (mode === 'horizontal') {
    return [
      { id: crypto.randomUUID(), rect: { x: 0, y: 0, width: 1, height: 0.5 }, assignment: null },
      { id: crypto.randomUUID(), rect: { x: 0, y: 0.5, width: 1, height: 0.5 }, assignment: null }
    ];
  }
  return [
    { id: crypto.randomUUID(), rect: { x: 0, y: 0, width: 0.5, height: 0.5 }, assignment: null },
    { id: crypto.randomUUID(), rect: { x: 0.5, y: 0, width: 0.5, height: 0.5 }, assignment: null },
    { id: crypto.randomUUID(), rect: { x: 0, y: 0.5, width: 0.5, height: 0.5 }, assignment: null },
    { id: crypto.randomUUID(), rect: { x: 0.5, y: 0.5, width: 0.5, height: 0.5 }, assignment: null }
  ];
}

export const LAYOUT_MODE_LABELS: Record<LayoutMode, string> = {
  quad: '2×2 Grid (4 zones)',
  vertical: 'Vertical split — Left / Right (2 zones)',
  horizontal: 'Horizontal split — Top / Bottom (2 zones)'
};
