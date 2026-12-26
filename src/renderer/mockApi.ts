import type {
  DisplayInfo,
  Layout,
  LaunchableAppInfo,
  RunningWindowInfo,
  ZoneApplyResult
} from '../shared/types';
import type { ScreenSplitApi } from '../preload/index';

/**
 * Dev-only stand-in for the preload bridge, used purely so the renderer can be
 * previewed in a plain browser (outside Electron) while iterating on the UI.
 * Never used in the real app: main.tsx only installs this when
 * `window.screenSplit` is absent, which is never true inside Electron.
 */
export function installMockApiIfNeeded(): void {
  if (window.screenSplit) return;

  const displays: DisplayInfo[] = [
    {
      id: 1,
      label: 'Display 1 (Primary — control panel)',
      bounds: { x: 0, y: 0, width: 1920, height: 1080 },
      isPrimary: true
    },
    {
      id: 2,
      label: 'Display 2 (3840x2160)',
      bounds: { x: 1920, y: 0, width: 3840, height: 2160 },
      isPrimary: false
    }
  ];

  let layout: Layout = {
    id: crypto.randomUUID(),
    name: 'Default',
    displayId: 2,
    mode: 'quad',
    zones: [
      {
        id: crypto.randomUUID(),
        rect: { x: 0, y: 0, width: 0.5, height: 0.5 },
        assignment: { type: 'running', exePath: 'C:/chrome.exe', titleHint: 'Dashboard — Chrome' }
      },
      {
        id: crypto.randomUUID(),
        rect: { x: 0.5, y: 0, width: 0.5, height: 0.5 },
        assignment: { type: 'launch', exePath: 'C:/obs.exe', args: [], displayName: 'OBS Studio' }
      },
      { id: crypto.randomUUID(), rect: { x: 0, y: 0.5, width: 0.5, height: 0.5 }, assignment: null },
      { id: crypto.randomUUID(), rect: { x: 0.5, y: 0.5, width: 0.5, height: 0.5 }, assignment: null }
    ]
  };

  const profiles: Layout[] = [layout];

  const runningWindows: RunningWindowInfo[] = [
    {
      id: 1,
      title: 'Dashboard — Chrome',
      exePath: 'C:/chrome.exe',
      processId: 1001,
      iconDataUrl: null
    },
    { id: 2, title: 'Inbox — Outlook', exePath: 'C:/outlook.exe', processId: 1002, iconDataUrl: null },
    { id: 3, title: 'main.ts — VS Code', exePath: 'C:/code.exe', processId: 1003, iconDataUrl: null }
  ];

  const launchableApps: LaunchableAppInfo[] = [
    { displayName: 'OBS Studio', exePath: 'C:/obs.exe', args: [], iconDataUrl: null },
    { displayName: 'Spotify', exePath: 'C:/spotify.exe', args: [], iconDataUrl: null },
    { displayName: 'Calculator', exePath: 'C:/calc.exe', args: [], iconDataUrl: null }
  ];

  function wait<T>(value: T, ms = 250): Promise<T> {
    return new Promise((resolve) => setTimeout(() => resolve(value), ms));
  }

  const api: ScreenSplitApi = {
    layout: {
      getActive: () => wait(layout),
      getProfiles: () => wait(profiles),
      save: (next) => {
        layout = next;
        const idx = profiles.findIndex((p) => p.id === next.id);
        if (idx >= 0) profiles[idx] = next;
        return wait(layout);
      },
      saveAs: (name, source) => {
        const copy = { ...source, id: crypto.randomUUID(), name };
        profiles.push(copy);
        layout = copy;
        return wait(copy);
      },
      setActive: (id) => {
        const found = profiles.find((p) => p.id === id);
        if (found) layout = found;
        return wait(layout);
      },
      delete: (id) => {
        const idx = profiles.findIndex((p) => p.id === id);
        if (idx >= 0) profiles.splice(idx, 1);
        return wait(profiles);
      },
      apply: (current) => {
        const results: ZoneApplyResult[] = current.zones.map((zone) => ({
          zoneId: zone.id,
          status: zone.assignment ? (Math.random() > 0.2 ? 'applied' : 'failed') : 'skipped',
          message: zone.assignment ? undefined : undefined
        }));
        return wait(results, 500);
      }
    },
    windows: {
      listRunning: () => wait(runningWindows, 400)
    },
    apps: {
      listLaunchable: () => wait(launchableApps, 400),
      browseExe: () =>
        wait({
          displayName: 'Browsed App',
          exePath: 'C:/browsed-app.exe',
          args: [],
          iconDataUrl: null
        })
    },
    displays: {
      list: () => wait(displays)
    }
  };

  window.screenSplit = api;
}
