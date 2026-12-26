import { Play } from 'lucide-react';
import type { DisplayInfo, Layout, LayoutMode } from '../shared/types';
import { LAYOUT_MODE_LABELS } from '../shared/layoutMath';
import { Button } from './components/ui/button';
import { Label } from './components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';

export interface ToolbarProps {
  layout: Layout;
  profiles: Layout[];
  displays: DisplayInfo[];
  onChangeDisplay: (displayId: number) => void;
  onChangeMode: (mode: LayoutMode) => void;
  onChangeProfile: (profileId: string) => void;
  onSave: () => void;
  onSaveAs: () => void;
  onDeleteProfile: () => void;
  onApply: () => void;
}

export function Toolbar({
  layout,
  profiles,
  displays,
  onChangeDisplay,
  onChangeMode,
  onChangeProfile,
  onSave,
  onSaveAs,
  onDeleteProfile,
  onApply
}: ToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border bg-card px-4 py-2.5">
      <Field label="Layout">
        <Select value={layout.mode} onValueChange={(v) => onChangeMode(v as LayoutMode)}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Select layout" />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(LAYOUT_MODE_LABELS) as LayoutMode[]).map((mode) => (
              <SelectItem key={mode} value={mode}>
                {LAYOUT_MODE_LABELS[mode]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Target display">
        <Select value={String(layout.displayId ?? '')} onValueChange={(v) => onChangeDisplay(Number(v))}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder="Select display" />
          </SelectTrigger>
          <SelectContent>
            {displays.map((d) => (
              <SelectItem key={d.id} value={String(d.id)}>
                {d.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Profile">
        <Select value={layout.id} onValueChange={onChangeProfile}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Select profile" />
          </SelectTrigger>
          <SelectContent>
            {profiles.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Button variant="secondary" size="sm" onClick={onSave}>
        Save
      </Button>
      <Button variant="secondary" size="sm" onClick={onSaveAs}>
        Save As…
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={onDeleteProfile}
        disabled={profiles.length <= 1}
      >
        Delete Profile
      </Button>

      <div className="flex-1" />

      <Button onClick={onApply}>
        <Play className="h-3.5 w-3.5" />
        Apply Layout
      </Button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
