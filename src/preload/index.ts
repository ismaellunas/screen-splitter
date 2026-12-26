import { contextBridge, ipcRenderer } from 'electron';
import type {
  DisplayInfo,
  Layout,
  LaunchableAppInfo,
  RunningWindowInfo,
  ZoneApplyResult
} from '../shared/types';

const api = {
  layout: {
    getActive: (): Promise<Layout> => ipcRenderer.invoke('layout:getActive'),
    getProfiles: (): Promise<Layout[]> => ipcRenderer.invoke('layout:getProfiles'),
    save: (layout: Layout): Promise<Layout> => ipcRenderer.invoke('layout:save', layout),
    saveAs: (name: string, layout: Layout): Promise<Layout> =>
      ipcRenderer.invoke('layout:saveAs', name, layout),
    setActive: (id: string): Promise<Layout> => ipcRenderer.invoke('layout:setActive', id),
    delete: (id: string): Promise<Layout[]> => ipcRenderer.invoke('layout:delete', id),
    apply: (layout: Layout): Promise<ZoneApplyResult[]> =>
      ipcRenderer.invoke('layout:apply', layout)
  },
  windows: {
    listRunning: (): Promise<RunningWindowInfo[]> => ipcRenderer.invoke('windows:listRunning')
  },
  apps: {
    listLaunchable: (): Promise<LaunchableAppInfo[]> => ipcRenderer.invoke('apps:listLaunchable'),
    browseExe: (): Promise<LaunchableAppInfo | null> => ipcRenderer.invoke('apps:browseExe')
  },
  displays: {
    list: (): Promise<DisplayInfo[]> => ipcRenderer.invoke('displays:list')
  }
};

contextBridge.exposeInMainWorld('screenSplit', api);

export type ScreenSplitApi = typeof api;
