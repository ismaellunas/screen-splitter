import { app } from 'electron';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import type { LaunchableAppInfo } from '../../shared/types';

const execFileAsync = promisify(execFile);

/**
 * Resolves every .lnk shortcut under the user's and all-users' Start Menu to its
 * target exe + arguments, using the WScript.Shell COM object (the standard way to
 * read a shortcut's target without a native dependency).
 */
const RESOLVE_SHORTCUTS_PS1 = `
$ErrorActionPreference = 'SilentlyContinue'
$shell = New-Object -ComObject WScript.Shell
$roots = @(
  (Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs'),
  (Join-Path $env:ProgramData 'Microsoft\\Windows\\Start Menu\\Programs')
)
$results = @()
foreach ($root in $roots) {
  if (-not (Test-Path $root)) { continue }
  Get-ChildItem -Path $root -Filter *.lnk -Recurse -File | ForEach-Object {
    try {
      $sc = $shell.CreateShortcut($_.FullName)
      $target = $sc.TargetPath
      if ($target -and (Test-Path $target) -and $target.ToLower().EndsWith('.exe')) {
        $results += [PSCustomObject]@{
          name = [System.IO.Path]::GetFileNameWithoutExtension($_.Name)
          target = $target
          args = $sc.Arguments
        }
      }
    } catch {}
  }
}
$results | ConvertTo-Json -Compress
`;

interface RawShortcut {
  name: string;
  target: string;
  args: string;
}

async function iconForPath(exePath: string): Promise<string | null> {
  try {
    const icon = await app.getFileIcon(exePath, { size: 'normal' });
    return icon.isEmpty() ? null : icon.toDataURL();
  } catch {
    return null;
  }
}

export async function listLaunchableApps(): Promise<LaunchableAppInfo[]> {
  if (process.platform !== 'win32') {
    // Start Menu shortcut scanning is Windows-only; other platforms rely on "Browse...".
    return [];
  }

  const dir = await mkdtemp(join(tmpdir(), 'screen-split-'));
  const scriptPath = join(dir, 'resolve-shortcuts.ps1');

  try {
    await writeFile(scriptPath, RESOLVE_SHORTCUTS_PS1, 'utf-8');
    const { stdout } = await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
      { maxBuffer: 1024 * 1024 * 16 }
    );

    const trimmed = stdout.trim();
    if (!trimmed) return [];

    const parsed = JSON.parse(trimmed) as RawShortcut | RawShortcut[];
    const raw = Array.isArray(parsed) ? parsed : [parsed];

    const seen = new Set<string>();
    const apps: LaunchableAppInfo[] = [];

    for (const entry of raw) {
      if (!entry?.target) continue;
      const key = entry.target.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      apps.push({
        displayName: entry.name,
        exePath: entry.target,
        args: entry.args ? splitArgs(entry.args) : [],
        iconDataUrl: await iconForPath(entry.target)
      });
    }

    apps.sort((a, b) => a.displayName.localeCompare(b.displayName));
    return apps;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Minimal shell-style arg splitting, good enough for shortcut Arguments strings. */
function splitArgs(argString: string): string[] {
  const matches = argString.match(/(?:[^\s"]+|"[^"]*")+/g);
  return matches ? matches.map((m) => m.replace(/^"|"$/g, '')) : [];
}
