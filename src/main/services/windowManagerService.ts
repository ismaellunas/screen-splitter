import { app } from 'electron';
import type { Window as NwmWindow } from 'node-window-manager';
import type { RunningWindowInfo } from '../../shared/types';

type Wm = typeof import('node-window-manager').windowManager;

/**
 * node-window-manager is a native addon. Load it lazily and behind a try/catch so a
 * missing/mismatched native build (wrong platform, native deps not rebuilt for
 * Electron's ABI, etc.) reports a clear per-call error instead of crashing the whole
 * main process at startup.
 */
let cachedWindowManager: Wm | null | undefined;

function getWindowManager(): Wm {
  if (cachedWindowManager === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      cachedWindowManager = (
        require('node-window-manager') as typeof import('node-window-manager')
      ).windowManager;
    } catch (err) {
      cachedWindowManager = null;
      console.error('node-window-manager failed to load:', err);
    }
  }
  if (!cachedWindowManager) {
    throw new Error(
      'Window control is unavailable: the native node-window-manager module failed to ' +
        'load. Run "npm run postinstall" (electron-rebuild) and restart the app.'
    );
  }
  return cachedWindowManager;
}

/** Titles/paths that are never useful to show or move (shells, our own app, etc.). */
const IGNORED_TITLE_PATTERNS = [/^$/, /^Program Manager$/i, /^Windows Input Experience$/i];

function isIgnorable(win: NwmWindow, title: string): boolean {
  if (IGNORED_TITLE_PATTERNS.some((re) => re.test(title))) return true;
  if (!win.path) return true;
  if (win.path === process.execPath) return true;
  return false;
}

async function iconForPath(exePath: string): Promise<string | null> {
  try {
    const icon = await app.getFileIcon(exePath, { size: 'normal' });
    return icon.isEmpty() ? null : icon.toDataURL();
  } catch {
    return null;
  }
}

export async function listRunningWindows(): Promise<RunningWindowInfo[]> {
  let windows: NwmWindow[];
  try {
    windows = getWindowManager().getWindows();
  } catch (err) {
    console.error(err);
    return [];
  }
  const seen = new Map<string, RunningWindowInfo>();

  for (const win of windows) {
    let title = '';
    try {
      title = win.getTitle();
    } catch {
      continue;
    }
    if (!win.isWindow() || !win.isVisible()) continue;
    if (isIgnorable(win, title)) continue;

    const key = `${win.path}::${title}`;
    if (seen.has(key)) continue;

    seen.set(key, {
      id: win.id,
      title,
      exePath: win.path,
      processId: win.processId,
      iconDataUrl: await iconForPath(win.path)
    });
  }

  return Array.from(seen.values());
}

/** Re-enumerates and finds the best current match for a saved assignment hint. */
export function findWindow(exePath: string, titleHint: string): NwmWindow | null {
  const windows = getWindowManager().getWindows();
  let fallback: NwmWindow | null = null;

  for (const win of windows) {
    if (win.path !== exePath) continue;
    if (!win.isWindow() || !win.isVisible()) continue;
    if (!fallback) fallback = win;
    let title = '';
    try {
      title = win.getTitle();
    } catch {
      continue;
    }
    if (title === titleHint) return win;
  }

  return fallback;
}

export function findWindowByProcessId(processId: number): NwmWindow | null {
  const windows = getWindowManager().getWindows();
  for (const win of windows) {
    if (win.processId !== processId) continue;
    if (!win.isWindow() || !win.isVisible()) continue;
    let title = '';
    try {
      title = win.getTitle();
    } catch {
      continue;
    }
    if (title) return win;
  }
  return null;
}

/** Moves/resizes a window to an absolute screen rect, restoring it first if maximized. */
export function moveWindowTo(
  win: NwmWindow,
  bounds: { x: number; y: number; width: number; height: number }
): void {
  win.restore();
  win.setBounds(bounds);
  win.bringToTop();
}
