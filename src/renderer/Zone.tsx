import { AppWindow, MonitorPlay, X } from 'lucide-react';
import type { Zone as ZoneType } from '../shared/types';
import { Button } from './components/ui/button';
import { cn } from './lib/utils';

interface ZoneProps {
  zone: ZoneType;
  label: string;
  style: React.CSSProperties;
  onAssignRunning: () => void;
  onAssignLaunch: () => void;
  onClear: () => void;
}

export function Zone({ zone, label, style, onAssignRunning, onAssignLaunch, onClear }: ZoneProps) {
  const assignment = zone.assignment;

  return (
    <div
      style={style}
      className={cn(
        'absolute flex flex-col gap-2 rounded-md border p-3 transition-colors',
        assignment ? 'border-primary/50 bg-primary/10' : 'border-border bg-card'
      )}
    >
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </h3>

      <div className="flex min-h-5 items-center gap-1.5 text-sm">
        {assignment ? (
          <>
            {assignment.type === 'running' ? (
              <AppWindow className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            ) : (
              <MonitorPlay className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            )}
            <span className="truncate">
              {assignment.type === 'running'
                ? assignment.titleHint
                : `${assignment.displayName} (launch)`}
            </span>
          </>
        ) : (
          <span className="italic text-muted-foreground">No app assigned</span>
        )}
      </div>

      <div className="mt-auto flex flex-wrap gap-1.5">
        <Button variant="outline" size="sm" onClick={onAssignRunning}>
          Select Running App
        </Button>
        <Button variant="outline" size="sm" onClick={onAssignLaunch}>
          Launch App
        </Button>
        {assignment ? (
          <Button variant="ghost" size="sm" onClick={onClear}>
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  );
}
