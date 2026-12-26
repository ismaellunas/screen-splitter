import { screen } from 'electron';
import { spawn } from 'node:child_process';
import type { Layout, Zone, ZoneApplyResult } from '../../shared/types';
import { findWindow, findWindowByProcessId, moveWindowTo } from './windowManagerService';

/**
 * Resolves the full physical bounds (not work area) of the target display. The
 * target is typically a video-wall matrix output presenting as one large
 * secondary display: it has no meaningful taskbar reservation, and the 4 zones
 * should cover its entire extent edge-to-edge.
 */
function resolveTargetBounds(displayId: number | null) {
  const displays = screen.getAllDisplays();
  const display =
    (displayId !== null && displays.find((d) => d.id === displayId)) ||
    screen.getPrimaryDisplay();
  return display.bounds;
}

function absoluteBounds(zone: Zone, targetBounds: Electron.Rectangle) {
  return {
    x: Math.round(targetBounds.x + zone.rect.x * targetBounds.width),
    y: Math.round(targetBounds.y + zone.rect.y * targetBounds.height),
    width: Math.round(zone.rect.width * targetBounds.width),
    height: Math.round(zone.rect.height * targetBounds.height)
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const LAUNCH_TIMEOUT_MS = 8000;
const LAUNCH_POLL_INTERVAL_MS = 300;

async function applyZone(zone: Zone, targetBounds: Electron.Rectangle): Promise<ZoneApplyResult> {
  const bounds = absoluteBounds(zone, targetBounds);
  const assignment = zone.assignment;

  if (!assignment) {
    return { zoneId: zone.id, status: 'skipped' };
  }

  try {
    if (assignment.type === 'running') {
      const win = findWindow(assignment.exePath, assignment.titleHint);
      if (!win) {
        return {
          zoneId: zone.id,
          status: 'failed',
          message: `Window "${assignment.titleHint}" is no longer running.`
        };
      }
      moveWindowTo(win, bounds);
      return { zoneId: zone.id, status: 'applied' };
    }

    // assignment.type === 'launch'
    let win = findWindow(assignment.exePath, '');

    if (!win) {
      const child = spawn(assignment.exePath, assignment.args, {
        detached: true,
        stdio: 'ignore'
      });
      child.unref();

      const deadline = Date.now() + LAUNCH_TIMEOUT_MS;
      while (!win && Date.now() < deadline) {
        await sleep(LAUNCH_POLL_INTERVAL_MS);
        win = child.pid ? findWindowByProcessId(child.pid) : null;
        if (!win) win = findWindow(assignment.exePath, '');
      }
    }

    if (!win) {
      return {
        zoneId: zone.id,
        status: 'failed',
        message: `"${assignment.displayName}" was launched but no window appeared in time.`
      };
    }

    moveWindowTo(win, bounds);
    return { zoneId: zone.id, status: 'applied' };
  } catch (err) {
    return {
      zoneId: zone.id,
      status: 'failed',
      message: err instanceof Error ? err.message : String(err)
    };
  }
}

export async function applyLayout(layout: Layout): Promise<ZoneApplyResult[]> {
  const targetBounds = resolveTargetBounds(layout.displayId);
  const results: ZoneApplyResult[] = [];
  for (const zone of layout.zones) {
    results.push(await applyZone(zone, targetBounds));
  }
  return results;
}
