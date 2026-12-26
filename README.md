# Screen Split

An Electron app (Windows-only target) that splits a screen into 4 configurable
zones and lets you assign a running application or a newly-launched one to each
zone. Each app keeps its own top-level OS window; the app moves/resizes it
(Win32, via `node-window-manager`) to exactly fill its zone — the same
"snap-to-zone" technique PowerToys FancyZones uses, rather than embedding
foreign windows inside this app's frame (which is unreliable across modern
apps on Windows).

## Multi-display / video-wall setup

This is built for a setup where:

- The **control panel** (this app's own window) runs on your **main monitor**.
- The **4 zones** are applied to a **second display** — typically a video-wall
  matrix/controller driving a 2x2 LED wall, which presents to Windows as one
  large unified secondary display.

In the toolbar, **"Target display"** picks which display the zone math and
window-moving targets — this is independent of where the control panel window
itself sits. On first run, if a second display is detected, it's selected
automatically. Zone math uses each display's full physical bounds (not the
work area), since a video-wall output has no meaningful taskbar to reserve
space for.

## Development

### Prerequisites (Windows)

`node-window-manager` (and its `extract-file-icon` dependency) are native
addons built from source on install, then rebuilt against Electron's ABI via
`@electron/rebuild` (wired up as a `postinstall` script). Before `npm install`,
make sure you have:

- Python 3.x on PATH
- Visual Studio Build Tools with the "Desktop development with C++" workload
  (or `npm install -g windows-build-tools` on older setups)

```bash
npm install
npm run dev
```

`npm run dev` only produces a fully working app on Windows (window
enumeration/moving and Start Menu scanning are Windows-specific). On macOS/
Linux the UI will run and `node-window-manager`'s window listing still works
for basic dev-loop testing, but Start Menu app discovery returns empty (use
"Browse for .exe…" instead) and window-moving behavior won't exactly match
Windows.

```bash
npm run typecheck   # type-check only
npm run build        # production build (main + preload + renderer)
npm run dist          # build + package a Windows installer (NSIS) + portable exe
```

### `npm run dist` must be run on Windows

electron-builder's packaging/NSIS step itself is cross-platform and doesn't
need Wine or any special tooling — it can run fine on macOS or Linux. The
actual blocker is `node-window-manager`: it's a native addon with no prebuilt
binaries, so it's compiled from source via `node-gyp` against a real
Windows/MSVC toolchain every time it's installed. That compilation step can
only produce a working Windows `.node` binary when it's run on Windows itself
— there's no practical cross-compile path for it from macOS or Linux (unlike
plain JS/Electron packaging). Concretely: `npm install` and `npm run dist`
for this project need to happen on an actual Windows machine (e.g. the one
driving the video wall), not on a Mac/Linux dev box, or the shipped build will
be missing real window-control support.

## Known limitations

- **Elevated apps**: moving/resizing a window belonging to a process running
  as Administrator requires this app to also run elevated — Windows silently
  blocks `SetWindowPos` otherwise. If a "running app" assignment keeps failing
  to move, check whether that app is elevated.
- **Resistant windows**: some apps (certain games, fixed-size legacy Win32
  apps, kiosk-mode apps) may refuse to resize. The apply step reports this
  per-zone instead of failing the whole layout.
- **Launch detection**: for "Launch application" zones, the app spawns the
  process and polls (up to ~8s) for a top-level window owned by that process
  ID. Apps that launch via an intermediate helper/launcher process (common for
  some Store-distributed or auto-updating apps) may not be detected this way.
- **Mixed DPI**: zone rectangles are computed from Electron's `screen` module,
  which reports each display's bounds already in the correct per-monitor
  coordinate space, but visually verify on your actual video-wall hardware.
