import type { Layout, Zone } from './types';

/**
 * Zones are always stored in a fixed [top-left, top-right, bottom-left, bottom-right]
 * order and derived from two shared split ratios (a "crosshair"), so the editor only
 * ever has to manipulate two numbers instead of four independent rects.
 */
export interface Splits {
  splitX: number;
  splitY: number;
}

export function getSplits(layout: Layout): Splits {
  const [tl] = layout.zones;
  return { splitX: tl.rect.width, splitY: tl.rect.height };
}

export function withSplits(layout: Layout, splits: Splits): Layout {
  const splitX = clamp01(splits.splitX);
  const splitY = clamp01(splits.splitY);
  const [tl, tr, bl, br] = layout.zones;

  const zones: Zone[] = [
    { ...tl, rect: { x: 0, y: 0, width: splitX, height: splitY } },
    { ...tr, rect: { x: splitX, y: 0, width: 1 - splitX, height: splitY } },
    { ...bl, rect: { x: 0, y: splitY, width: splitX, height: 1 - splitY } },
    { ...br, rect: { x: splitX, y: splitY, width: 1 - splitX, height: 1 - splitY } }
  ];

  return { ...layout, zones };
}

const MIN_SPLIT = 0.08;
const MAX_SPLIT = 1 - MIN_SPLIT;

function clamp01(v: number): number {
  return Math.min(MAX_SPLIT, Math.max(MIN_SPLIT, v));
}

export const ZONE_LABELS = ['Top Left', 'Top Right', 'Bottom Left', 'Bottom Right'] as const;
