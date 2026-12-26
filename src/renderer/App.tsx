import { useEffect, useState } from 'react';
import type { AppAssignment, DisplayInfo, Layout, LayoutMode, ZoneApplyResult } from '../shared/types';
import { createZonesForMode, withSplits } from '../shared/layoutMath';
import { Toolbar } from './Toolbar';
import { LayoutEditor } from './LayoutEditor';
import { SidePane } from './SidePane';
import { AppPickerDialog } from './AppPickerDialog';

interface PickerState {
  zoneIndex: number;
  tab: 'running' | 'launch';
}

export function App() {
  const [layout, setLayout] = useState<Layout | null>(null);
  const [profiles, setProfiles] = useState<Layout[]>([]);
  const [displays, setDisplays] = useState<DisplayInfo[]>([]);
  const [lastResults, setLastResults] = useState<ZoneApplyResult[]>([]);
  const [picker, setPicker] = useState<PickerState | null>(null);

  useEffect(() => {
    (async () => {
      const [activeLayout, allProfiles, allDisplays] = await Promise.all([
        window.screenSplit.layout.getActive(),
        window.screenSplit.layout.getProfiles(),
        window.screenSplit.displays.list()
      ]);

      let next = activeLayout;
      // The control panel lives on the main monitor; the 4 zones are meant to target
      // the *other* display (e.g. a video-wall matrix output). Default to that.
      if (next.displayId === null) {
        const nonPrimary = allDisplays.find((d) => !d.isPrimary);
        if (nonPrimary) {
          next = { ...next, displayId: nonPrimary.id };
          next = await window.screenSplit.layout.save(next);
        }
      }

      setLayout(next);
      setProfiles(allProfiles);
      setDisplays(allDisplays);
    })();
  }, []);

  async function persist(next: Layout): Promise<void> {
    const saved = await window.screenSplit.layout.save(next);
    setLayout(saved);
  }

  async function applyAndShowResults(current: Layout): Promise<void> {
    const results = await window.screenSplit.layout.apply(current);
    setLastResults(results);
  }

  if (!layout) {
    return <div className="flex h-screen items-center justify-center text-muted-foreground">Loading…</div>;
  }

  function currentDisplay(): DisplayInfo | null {
    return displays.find((d) => d.id === layout!.displayId) ?? displays[0] ?? null;
  }

  async function handleSplitCommit(splitX: number, splitY: number): Promise<void> {
    const next = withSplits(layout!, { splitX, splitY });
    await persist(next);
    await applyAndShowResults(next);
  }

  async function handleAssign(zoneIndex: number, assignment: AppAssignment): Promise<void> {
    const zones = layout!.zones.slice();
    zones[zoneIndex] = { ...zones[zoneIndex], assignment };
    await persist({ ...layout!, zones });
    setPicker(null);
  }

  async function handleClear(zoneIndex: number): Promise<void> {
    const zones = layout!.zones.slice();
    zones[zoneIndex] = { ...zones[zoneIndex], assignment: null };
    await persist({ ...layout!, zones });
  }

  async function handleChangeMode(mode: LayoutMode): Promise<void> {
    if (mode === layout!.mode) return;
    const hasAssignments = layout!.zones.some((z) => z.assignment !== null);
    if (hasAssignments) {
      const ok = window.confirm(
        'Changing the layout shape resets zone count and clears current app assignments. Continue?'
      );
      if (!ok) return;
    }
    await persist({ ...layout!, mode, zones: createZonesForMode(mode) });
  }

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <Toolbar
        layout={layout}
        profiles={profiles}
        displays={displays}
        onChangeDisplay={async (displayId) => {
          await persist({ ...layout, displayId });
        }}
        onChangeMode={handleChangeMode}
        onChangeProfile={async (profileId) => {
          const next = await window.screenSplit.layout.setActive(profileId);
          setLayout(next);
        }}
        onSave={async () => {
          await persist(layout);
          setProfiles(await window.screenSplit.layout.getProfiles());
        }}
        onSaveAs={async () => {
          const name = window.prompt('Profile name', `${layout.name} copy`);
          if (!name) return;
          const next = await window.screenSplit.layout.saveAs(name, layout);
          setLayout(next);
          setProfiles(await window.screenSplit.layout.getProfiles());
        }}
        onDeleteProfile={async () => {
          if (profiles.length <= 1) return;
          if (!window.confirm(`Delete profile "${layout.name}"?`)) return;
          setProfiles(await window.screenSplit.layout.delete(layout.id));
          setLayout(await window.screenSplit.layout.getActive());
        }}
        onApply={() => applyAndShowResults(layout)}
      />

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          <LayoutEditor
            layout={layout}
            targetDisplay={currentDisplay()}
            onSplitCommit={handleSplitCommit}
            onAssignRunning={(zoneIndex) => setPicker({ zoneIndex, tab: 'running' })}
            onAssignLaunch={(zoneIndex) => setPicker({ zoneIndex, tab: 'launch' })}
            onClear={handleClear}
          />
        </div>
        <SidePane
          layout={layout}
          lastResults={lastResults}
          onManualSplit={handleSplitCommit}
        />
      </div>

      <AppPickerDialog
        open={picker !== null}
        zoneLabel={picker ? `Zone ${picker.zoneIndex + 1}` : ''}
        initialTab={picker?.tab ?? 'running'}
        onSelect={(assignment) => {
          if (picker) handleAssign(picker.zoneIndex, assignment);
        }}
        onOpenChange={(open) => {
          if (!open) setPicker(null);
        }}
      />
    </div>
  );
}
