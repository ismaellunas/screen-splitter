import { useEffect, useRef } from 'react';
import type { DisplayInfo, Layout, Zone as ZoneType } from '../shared/types';
import { getSplits, withSplits, zoneLabels } from '../shared/layoutMath';
import { Zone } from './Zone';

export interface LayoutEditorProps {
  layout: Layout;
  targetDisplay: DisplayInfo | null;
  onSplitCommit: (splitX: number, splitY: number) => void;
  onAssignRunning: (zoneIndex: number) => void;
  onAssignLaunch: (zoneIndex: number) => void;
  onClear: (zoneIndex: number) => void;
}

function pct(n: number): string {
  return `${(n * 100).toFixed(3)}%`;
}

function rectStyle(rect: ZoneType['rect']): React.CSSProperties {
  return { left: pct(rect.x), top: pct(rect.y), width: pct(rect.width), height: pct(rect.height) };
}

export function LayoutEditor({
  layout,
  targetDisplay,
  onSplitCommit,
  onAssignRunning,
  onAssignLaunch,
  onClear
}: LayoutEditorProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const zoneRefs = useRef<Array<HTMLDivElement | null>>([]);
  const vDividerRef = useRef<HTMLDivElement>(null);
  const hDividerRef = useRef<HTMLDivElement>(null);
  const splits = useRef(getSplits(layout));

  useEffect(() => {
    splits.current = getSplits(layout);
  }, [layout]);

  function livePreview(splitX: number, splitY: number): void {
    const preview = withSplits(layout, { splitX, splitY });
    preview.zones.forEach((zone, i) => {
      const el = zoneRefs.current[i];
      if (!el) return;
      const r = rectStyle(zone.rect);
      el.style.left = r.left as string;
      el.style.top = r.top as string;
      el.style.width = r.width as string;
      el.style.height = r.height as string;
    });
    if (vDividerRef.current) vDividerRef.current.style.left = pct(splitX);
    if (hDividerRef.current) hDividerRef.current.style.top = pct(splitY);
  }

  function startDrag(axis: 'x' | 'y'): void {
    const onMove = (e: MouseEvent) => {
      const box = gridRef.current?.getBoundingClientRect();
      if (!box) return;
      if (axis === 'x') {
        splits.current = { ...splits.current, splitX: (e.clientX - box.left) / box.width };
      } else {
        splits.current = { ...splits.current, splitY: (e.clientY - box.top) / box.height };
      }
      livePreview(splits.current.splitX, splits.current.splitY);
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      onSplitCommit(splits.current.splitX, splits.current.splitY);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  const { splitX, splitY } = splits.current;
  const aspectRatio = targetDisplay
    ? `${targetDisplay.bounds.width} / ${targetDisplay.bounds.height}`
    : '16 / 9';
  const labels = zoneLabels(layout.mode);
  const showVerticalDivider = layout.mode === 'quad' || layout.mode === 'vertical';
  const showHorizontalDivider = layout.mode === 'quad' || layout.mode === 'horizontal';

  return (
    <div className="flex h-full items-center justify-center p-6">
      <div
        ref={gridRef}
        className="relative w-full max-w-5xl overflow-hidden rounded-lg border border-border"
        style={{ aspectRatio }}
      >
        {layout.zones.map((zone, i) => (
          <div
            key={zone.id}
            ref={(el) => {
              zoneRefs.current[i] = el;
            }}
            style={rectStyle(zone.rect)}
            className="absolute"
          >
            <Zone
              zone={zone}
              label={labels[i]}
              style={{ position: 'absolute', inset: 2 }}
              onAssignRunning={() => onAssignRunning(i)}
              onAssignLaunch={() => onAssignLaunch(i)}
              onClear={() => onClear(i)}
            />
          </div>
        ))}

        {showVerticalDivider ? (
          <div
            ref={vDividerRef}
            onMouseDown={(e) => {
              e.preventDefault();
              startDrag('x');
            }}
            className="absolute inset-y-0 z-10 -ml-[3px] w-[5px] cursor-col-resize bg-primary/70 transition-colors hover:bg-primary"
            style={{ left: pct(splitX) }}
          />
        ) : null}
        {showHorizontalDivider ? (
          <div
            ref={hDividerRef}
            onMouseDown={(e) => {
              e.preventDefault();
              startDrag('y');
            }}
            className="absolute inset-x-0 z-10 -mt-[3px] h-[5px] cursor-row-resize bg-primary/70 transition-colors hover:bg-primary"
            style={{ top: pct(splitY) }}
          />
        ) : null}
      </div>
    </div>
  );
}
