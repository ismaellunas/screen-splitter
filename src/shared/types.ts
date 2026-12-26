/** A zone's bounds, expressed as ratios (0-1) of the chosen display's work area. */
export interface ZoneRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type AppAssignment =
  | { type: 'running'; exePath: string; titleHint: string }
  | { type: 'launch'; exePath: string; args: string[]; displayName: string }
  | null;

export interface Zone {
  id: string;
  rect: ZoneRect;
  assignment: AppAssignment;
}

/**
 * quad: 2x2 grid (4 zones). vertical: one vertical divider (2 zones, left/right).
 * horizontal: one horizontal divider (2 zones, top/bottom).
 */
export type LayoutMode = 'quad' | 'vertical' | 'horizontal';

export interface Layout {
  id: string;
  name: string;
  displayId: number | null;
  mode: LayoutMode;
  zones: Zone[];
}

export interface RunningWindowInfo {
  id: number;
  title: string;
  exePath: string;
  processId: number;
  iconDataUrl: string | null;
}

export interface LaunchableAppInfo {
  displayName: string;
  exePath: string;
  args: string[];
  iconDataUrl: string | null;
}

export interface DisplayInfo {
  id: number;
  label: string;
  /** Full physical bounds of the display (not the work area) — what zone math targets. */
  bounds: { x: number; y: number; width: number; height: number };
  isPrimary: boolean;
}

export interface ZoneApplyResult {
  zoneId: string;
  status: 'skipped' | 'applied' | 'failed';
  message?: string;
}
