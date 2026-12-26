import { useEffect, useState } from 'react';
import { FolderOpen, Search } from 'lucide-react';
import type { AppAssignment, LaunchableAppInfo, RunningWindowInfo } from '../shared/types';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from './components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './components/ui/tabs';
import { Input } from './components/ui/input';
import { Button } from './components/ui/button';

interface AppPickerDialogProps {
  open: boolean;
  zoneLabel: string;
  initialTab: 'running' | 'launch';
  onSelect: (assignment: AppAssignment) => void;
  onOpenChange: (open: boolean) => void;
}

export function AppPickerDialog({
  open,
  zoneLabel,
  initialTab,
  onSelect,
  onOpenChange
}: AppPickerDialogProps) {
  const [tab, setTab] = useState<'running' | 'launch'>(initialTab);
  const [search, setSearch] = useState('');
  const [runningWindows, setRunningWindows] = useState<RunningWindowInfo[] | null>(null);
  const [launchableApps, setLaunchableApps] = useState<LaunchableAppInfo[] | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setSearch('');
    setRunningWindows(null);
    setLaunchableApps(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (tab === 'running' && runningWindows === null) {
      window.screenSplit.windows.listRunning().then(setRunningWindows);
    }
    if (tab === 'launch' && launchableApps === null) {
      window.screenSplit.apps.listLaunchable().then(setLaunchableApps);
    }
  }, [open, tab, runningWindows, launchableApps]);

  async function handleBrowse(): Promise<void> {
    const picked = await window.screenSplit.apps.browseExe();
    if (!picked) return;
    onSelect({
      type: 'launch',
      exePath: picked.exePath,
      args: picked.args,
      displayName: picked.displayName
    });
  }

  const filteredWindows =
    runningWindows?.filter((w) => w.title.toLowerCase().includes(search.toLowerCase())) ?? null;
  const filteredApps =
    launchableApps?.filter((a) => a.displayName.toLowerCase().includes(search.toLowerCase())) ??
    null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[70vh] gap-0 p-0">
        <DialogHeader className="flex-row items-center justify-between space-y-0">
          <DialogTitle>Assign — {zoneLabel}</DialogTitle>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as 'running' | 'launch')} className="px-4 pt-3">
          <TabsList>
            <TabsTrigger value="running">Running</TabsTrigger>
            <TabsTrigger value="launch">Launch</TabsTrigger>
          </TabsList>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              placeholder="Search…"
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <TabsContent value="running" className="mt-3 max-h-72 overflow-y-auto">
            {filteredWindows === null ? (
              <EmptyState>Loading running windows…</EmptyState>
            ) : filteredWindows.length === 0 ? (
              <EmptyState>No matching running windows.</EmptyState>
            ) : (
              <ul className="flex flex-col gap-0.5 pb-3">
                {filteredWindows.map((win) => (
                  <li key={`${win.exePath}-${win.id}`}>
                    <button
                      className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
                      onClick={() =>
                        onSelect({ type: 'running', exePath: win.exePath, titleHint: win.title })
                      }
                    >
                      {win.iconDataUrl ? (
                        <img src={win.iconDataUrl} className="h-5 w-5 shrink-0" alt="" />
                      ) : (
                        <span className="h-5 w-5 shrink-0" />
                      )}
                      <span className="truncate">{win.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="launch" className="mt-3 max-h-72 overflow-y-auto">
            {filteredApps === null ? (
              <EmptyState>Scanning Start Menu…</EmptyState>
            ) : filteredApps.length === 0 ? (
              <EmptyState>
                {launchableApps?.length === 0
                  ? 'No Start Menu shortcuts found. Use "Browse for .exe…" below.'
                  : 'No matching apps.'}
              </EmptyState>
            ) : (
              <ul className="flex flex-col gap-0.5 pb-3">
                {filteredApps.map((app) => (
                  <li key={app.exePath}>
                    <button
                      className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
                      onClick={() =>
                        onSelect({
                          type: 'launch',
                          exePath: app.exePath,
                          args: app.args,
                          displayName: app.displayName
                        })
                      }
                    >
                      {app.iconDataUrl ? (
                        <img src={app.iconDataUrl} className="h-5 w-5 shrink-0" alt="" />
                      ) : (
                        <span className="h-5 w-5 shrink-0" />
                      )}
                      <span className="truncate">{app.displayName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={handleBrowse}>
            <FolderOpen className="h-3.5 w-3.5" />
            Browse for .exe…
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="py-6 text-center text-sm text-muted-foreground">{children}</div>;
}
