import { ipcMain, dialog, screen, app, BrowserWindow } from 'electron';
import { basename } from 'node:path';
import type { DisplayInfo, Layout, LaunchableAppInfo } from '../shared/types';
import * as layoutStore from './services/layoutStore';
import * as windowManagerService from './services/windowManagerService';
import * as appDiscoveryService from './services/appDiscoveryService';
import * as zoneApplyService from './services/zoneApplyService';

export function registerIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  ipcMain.handle('layout:getActive', () => layoutStore.getActiveProfile());
  ipcMain.handle('layout:getProfiles', () => layoutStore.getProfiles());
  ipcMain.handle('layout:save', (_e, layout: Layout) => {
    layoutStore.saveProfile(layout);
    return layout;
  });
  ipcMain.handle('layout:saveAs', (_e, name: string, layout: Layout) =>
    layoutStore.saveProfileAs(name, layout)
  );
  ipcMain.handle('layout:setActive', (_e, id: string) => {
    layoutStore.setActiveProfile(id);
    return layoutStore.getActiveProfile();
  });
  ipcMain.handle('layout:delete', (_e, id: string) => {
    layoutStore.deleteProfile(id);
    return layoutStore.getProfiles();
  });
  ipcMain.handle('layout:apply', (_e, layout: Layout) => zoneApplyService.applyLayout(layout));

  ipcMain.handle('windows:listRunning', () => windowManagerService.listRunningWindows());
  ipcMain.handle('apps:listLaunchable', () => appDiscoveryService.listLaunchableApps());

  ipcMain.handle('apps:browseExe', async (): Promise<LaunchableAppInfo | null> => {
    const win = getMainWindow();
    const filters =
      process.platform === 'win32'
        ? [{ name: 'Applications', extensions: ['exe'] }]
        : [{ name: 'Applications', extensions: ['*'] }];

    const result = win
      ? await dialog.showOpenDialog(win, { properties: ['openFile'], filters })
      : await dialog.showOpenDialog({ properties: ['openFile'], filters });

    if (result.canceled || result.filePaths.length === 0) return null;

    const exePath = result.filePaths[0];
    let iconDataUrl: string | null = null;
    try {
      const icon = await app.getFileIcon(exePath, { size: 'normal' });
      iconDataUrl = icon.isEmpty() ? null : icon.toDataURL();
    } catch {
      iconDataUrl = null;
    }

    return {
      displayName: basename(exePath).replace(/\.[^.]+$/, ''),
      exePath,
      args: [],
      iconDataUrl
    };
  });

  ipcMain.handle('displays:list', (): DisplayInfo[] => {
    const primary = screen.getPrimaryDisplay();
    return screen.getAllDisplays().map((d, idx) => ({
      id: d.id,
      label:
        d.id === primary.id
          ? `Display ${idx + 1} (Primary — control panel)`
          : `Display ${idx + 1} (${d.bounds.width}x${d.bounds.height})`,
      bounds: d.bounds,
      isPrimary: d.id === primary.id
    }));
  });
}
