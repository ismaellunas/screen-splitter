import type { Layout, ZoneApplyResult } from '../shared/types';
import { getSplits } from '../shared/layoutMath';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Badge } from './components/ui/badge';
import { Separator } from './components/ui/separator';

export interface SidePaneProps {
  layout: Layout;
  lastResults: ZoneApplyResult[];
  onManualSplit: (splitX: number, splitY: number) => void;
}

export function SidePane({ layout, lastResults, onManualSplit }: SidePaneProps) {
  const { splitX, splitY } = getSplits(layout);

  return (
    <div className="flex w-72 flex-col gap-4 overflow-y-auto border-l border-border bg-card p-4">
      <Card>
        <CardHeader>
          <CardTitle>Manual split</CardTitle>
        </CardHeader>
        <CardContent>
          {(layout.mode === 'quad' || layout.mode === 'vertical') && (
            <ManualRow
              label={layout.mode === 'quad' ? 'Vertical split (X %)' : 'Left / Right split (%)'}
              value={Math.round(splitX * 100)}
              onChange={(v) => onManualSplit(v / 100, splitY)}
            />
          )}
          {(layout.mode === 'quad' || layout.mode === 'horizontal') && (
            <ManualRow
              label={layout.mode === 'quad' ? 'Horizontal split (Y %)' : 'Top / Bottom split (%)'}
              value={Math.round(splitY * 100)}
              onChange={(v) => onManualSplit(splitX, v / 100)}
            />
          )}
        </CardContent>
      </Card>

      <p className="text-xs leading-relaxed text-muted-foreground">
        The control panel stays on this monitor. "Target display" in the toolbar is the screen
        that actually gets split (e.g. your video-wall matrix output).
      </p>

      {lastResults.length > 0 ? (
        <>
          <Separator />
          <Card>
            <CardHeader>
              <CardTitle>Last apply result</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-1.5">
                {lastResults.map((r) => (
                  <li key={r.zoneId} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-muted-foreground">
                      {r.zoneId.slice(0, 8)}…
                      {r.message ? `: ${r.message}` : ''}
                    </span>
                    <Badge
                      variant={
                        r.status === 'applied'
                          ? 'success'
                          : r.status === 'failed'
                            ? 'destructive'
                            : 'secondary'
                      }
                    >
                      {r.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}

function ManualRow({
  label,
  value,
  onChange
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label className="font-normal text-foreground">{label}</Label>
      <Input
        type="number"
        min={8}
        max={92}
        value={value}
        className="w-20"
        onChange={(e) => {
          const v = Math.min(92, Math.max(8, Number(e.target.value) || value));
          onChange(v);
        }}
      />
    </div>
  );
}
