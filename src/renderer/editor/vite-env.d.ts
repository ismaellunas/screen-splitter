import type { ScreenSplitApi } from '../../preload/index';

declare global {
  interface Window {
    screenSplit: ScreenSplitApi;
  }
}

export {};
