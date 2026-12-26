import type { DisplayInfo, Layout, Zone } from '../../shared/types';
import { getSplits, withSplits, ZONE_LABELS } from '../../shared/layoutMath';

export interface GridHandlers {
  onSplitCommit(splitX: number, splitY: number): void;
  onAssignRunning(zoneIndex: number): void;
  onAssignLaunch(zoneIndex: number): void;
  onClear(zoneIndex: number): void;
}

function pct(n: number): string {
  return `${(n * 100).toFixed(3)}%`;
}

function applyZoneRect(el: HTMLElement, rect: Zone['rect']): void {
  el.style.left = pct(rect.x);
  el.style.top = pct(rect.y);
  el.style.width = pct(rect.width);
  el.style.height = pct(rect.height);
}

export function renderGrid(
  container: HTMLElement,
  layout: Layout,
  targetDisplay: DisplayInfo | null,
  handlers: GridHandlers
): void {
  container.innerHTML = '';

  const gridBox = document.createElement('div');
  gridBox.className = 'grid-box';
  if (targetDisplay) {
    gridBox.style.aspectRatio = `${targetDisplay.bounds.width} / ${targetDisplay.bounds.height}`;
  }

  let { splitX, splitY } = getSplits(layout);

  const zoneEls: HTMLElement[] = layout.zones.map((zone, i) => {
    const el = document.createElement('div');
    el.className = 'zone' + (zone.assignment ? ' has-app' : '');
    applyZoneRect(el, zone.rect);

    const h = document.createElement('h3');
    h.textContent = ZONE_LABELS[i];
    el.appendChild(h);

    const assignmentRow = document.createElement('div');
    assignmentRow.className = 'assignment';
    if (zone.assignment) {
      const label = document.createElement('span');
      label.textContent =
        zone.assignment.type === 'running'
          ? zone.assignment.titleHint
          : `${zone.assignment.displayName} (launch)`;
      assignmentRow.appendChild(label);
    } else {
      const empty = document.createElement('span');
      empty.className = 'empty';
      empty.textContent = 'No app assigned';
      assignmentRow.appendChild(empty);
    }
    el.appendChild(assignmentRow);

    const actions = document.createElement('div');
    actions.className = 'zone-actions';

    const runningBtn = document.createElement('button');
    runningBtn.textContent = 'Select Running App';
    runningBtn.addEventListener('click', () => handlers.onAssignRunning(i));

    const launchBtn = document.createElement('button');
    launchBtn.textContent = 'Launch App';
    launchBtn.addEventListener('click', () => handlers.onAssignLaunch(i));

    actions.append(runningBtn, launchBtn);

    if (zone.assignment) {
      const clearBtn = document.createElement('button');
      clearBtn.textContent = 'Clear';
      clearBtn.addEventListener('click', () => handlers.onClear(i));
      actions.appendChild(clearBtn);
    }

    el.appendChild(actions);
    return el;
  });

  const vDivider = document.createElement('div');
  vDivider.className = 'divider vertical';
  vDivider.style.left = pct(splitX);

  const hDivider = document.createElement('div');
  hDivider.className = 'divider horizontal';
  hDivider.style.top = pct(splitY);

  gridBox.append(...zoneEls, vDivider, hDivider);
  container.appendChild(gridBox);

  function livePreview(nextSplitX: number, nextSplitY: number): void {
    const preview = withSplits(layout, { splitX: nextSplitX, splitY: nextSplitY });
    preview.zones.forEach((zone, i) => applyZoneRect(zoneEls[i], zone.rect));
    vDivider.style.left = pct(nextSplitX);
    hDivider.style.top = pct(nextSplitY);
  }

  function startDrag(axis: 'x' | 'y'): void {
    const onMove = (e: MouseEvent) => {
      const box = gridBox.getBoundingClientRect();
      if (axis === 'x') {
        splitX = (e.clientX - box.left) / box.width;
      } else {
        splitY = (e.clientY - box.top) / box.height;
      }
      livePreview(splitX, splitY);
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      handlers.onSplitCommit(splitX, splitY);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  vDivider.addEventListener('mousedown', (e) => {
    e.preventDefault();
    startDrag('x');
  });
  hDivider.addEventListener('mousedown', (e) => {
    e.preventDefault();
    startDrag('y');
  });
}
