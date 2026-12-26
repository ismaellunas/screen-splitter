import type { DisplayInfo, Layout, ZoneApplyResult } from '../../shared/types';
import { getSplits, withSplits } from '../../shared/layoutMath';
import { renderGrid } from './LayoutEditor';
import { openAppPicker } from './AppPickerDialog';

const root = document.getElementById('app')!;

let layout: Layout;
let profiles: Layout[] = [];
let displays: DisplayInfo[] = [];
let lastResults: ZoneApplyResult[] = [];

async function init(): Promise<void> {
  const [activeLayout, allProfiles, allDisplays] = await Promise.all([
    window.screenSplit.layout.getActive(),
    window.screenSplit.layout.getProfiles(),
    window.screenSplit.displays.list()
  ]);

  layout = activeLayout;
  profiles = allProfiles;
  displays = allDisplays;

  // The control panel lives on the main monitor; the 4 zones are meant to target
  // the *other* display (e.g. a video-wall matrix output). Default to that.
  if (layout.displayId === null) {
    const nonPrimary = displays.find((d) => !d.isPrimary);
    if (nonPrimary) {
      layout = { ...layout, displayId: nonPrimary.id };
      await window.screenSplit.layout.save(layout);
    }
  }

  render();
}

function currentDisplay(): DisplayInfo | null {
  return displays.find((d) => d.id === layout.displayId) ?? displays[0] ?? null;
}

async function persist(next: Layout): Promise<void> {
  layout = next;
  layout = await window.screenSplit.layout.save(layout);
}

async function applyAndShowResults(): Promise<void> {
  lastResults = await window.screenSplit.layout.apply(layout);
  render();
}

function render(): void {
  root.innerHTML = '';
  root.appendChild(buildToolbar());

  const main = document.createElement('div');
  main.className = 'main';

  const editorPane = document.createElement('div');
  editorPane.className = 'editor-pane';
  main.appendChild(editorPane);
  main.appendChild(buildSidePane());

  root.appendChild(main);

  renderGrid(editorPane, layout, currentDisplay(), {
    onSplitCommit: async (splitX, splitY) => {
      const next = withSplits(layout, { splitX, splitY });
      await persist(next);
      await applyAndShowResults();
    },
    onAssignRunning: (zoneIndex) => {
      openAppPicker(`Zone ${zoneIndex + 1}`, 'running', async (assignment) => {
        const zones = layout.zones.slice();
        zones[zoneIndex] = { ...zones[zoneIndex], assignment };
        await persist({ ...layout, zones });
        render();
      });
    },
    onAssignLaunch: (zoneIndex) => {
      openAppPicker(`Zone ${zoneIndex + 1}`, 'launch', async (assignment) => {
        const zones = layout.zones.slice();
        zones[zoneIndex] = { ...zones[zoneIndex], assignment };
        await persist({ ...layout, zones });
        render();
      });
    },
    onClear: async (zoneIndex) => {
      const zones = layout.zones.slice();
      zones[zoneIndex] = { ...zones[zoneIndex], assignment: null };
      await persist({ ...layout, zones });
      render();
    }
  });
}

function buildToolbar(): HTMLElement {
  const toolbar = document.createElement('div');
  toolbar.className = 'toolbar';

  const displaySelect = document.createElement('select');
  displaySelect.title = 'Which screen the 4 zones are applied to';
  for (const d of displays) {
    const opt = document.createElement('option');
    opt.value = String(d.id);
    opt.textContent = d.label;
    opt.selected = d.id === layout.displayId;
    displaySelect.appendChild(opt);
  }
  displaySelect.addEventListener('change', async () => {
    await persist({ ...layout, displayId: Number(displaySelect.value) });
    render();
  });

  const profileSelect = document.createElement('select');
  for (const p of profiles) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.name;
    opt.selected = p.id === layout.id;
    profileSelect.appendChild(opt);
  }
  profileSelect.addEventListener('change', async () => {
    layout = await window.screenSplit.layout.setActive(profileSelect.value);
    render();
  });

  const saveBtn = document.createElement('button');
  saveBtn.textContent = 'Save';
  saveBtn.addEventListener('click', async () => {
    await persist(layout);
    profiles = await window.screenSplit.layout.getProfiles();
    render();
  });

  const saveAsBtn = document.createElement('button');
  saveAsBtn.textContent = 'Save As…';
  saveAsBtn.addEventListener('click', async () => {
    const name = window.prompt('Profile name', `${layout.name} copy`);
    if (!name) return;
    layout = await window.screenSplit.layout.saveAs(name, layout);
    profiles = await window.screenSplit.layout.getProfiles();
    render();
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.textContent = 'Delete Profile';
  deleteBtn.addEventListener('click', async () => {
    if (profiles.length <= 1) return;
    if (!window.confirm(`Delete profile "${layout.name}"?`)) return;
    profiles = await window.screenSplit.layout.delete(layout.id);
    layout = await window.screenSplit.layout.getActive();
    render();
  });

  const spacer = document.createElement('div');
  spacer.className = 'spacer';

  const applyBtn = document.createElement('button');
  applyBtn.className = 'primary';
  applyBtn.textContent = 'Apply Layout';
  applyBtn.addEventListener('click', () => applyAndShowResults());

  toolbar.append(
    labeled('Target display', displaySelect),
    labeled('Profile', profileSelect),
    saveBtn,
    saveAsBtn,
    deleteBtn,
    spacer,
    applyBtn
  );

  return toolbar;
}

function labeled(text: string, el: HTMLElement): HTMLElement {
  const wrap = document.createElement('label');
  wrap.style.display = 'flex';
  wrap.style.alignItems = 'center';
  wrap.style.gap = '6px';
  wrap.style.fontSize = '12px';
  wrap.style.color = 'var(--text-dim)';
  wrap.textContent = text;
  wrap.appendChild(el);
  return wrap;
}

function buildSidePane(): HTMLElement {
  const pane = document.createElement('div');
  pane.className = 'side-pane';

  const h = document.createElement('h2');
  h.textContent = 'Manual split';
  pane.appendChild(h);

  const { splitX, splitY } = getSplits(layout);

  pane.appendChild(
    manualRow('Vertical split (X %)', Math.round(splitX * 100), async (value) => {
      const next = withSplits(layout, { splitX: value / 100, splitY });
      await persist(next);
      await applyAndShowResults();
    })
  );
  pane.appendChild(
    manualRow('Horizontal split (Y %)', Math.round(splitY * 100), async (value) => {
      const next = withSplits(layout, { splitX, splitY: value / 100 });
      await persist(next);
      await applyAndShowResults();
    })
  );

  const note = document.createElement('p');
  note.style.fontSize = '12px';
  note.style.color = 'var(--text-dim)';
  note.textContent =
    'The control panel stays on this monitor. "Target display" above is the screen ' +
    'that actually gets split into 4 zones (e.g. your video-wall matrix output).';
  pane.appendChild(note);

  if (lastResults.length > 0) {
    const h2 = document.createElement('h2');
    h2.textContent = 'Last apply result';
    pane.appendChild(h2);

    const list = document.createElement('ul');
    list.className = 'status-list';
    for (const r of lastResults) {
      const li = document.createElement('li');
      li.className = r.status;
      li.textContent = `${r.zoneId.slice(0, 4)}… — ${r.status}${r.message ? `: ${r.message}` : ''}`;
      list.appendChild(li);
    }
    pane.appendChild(list);
  }

  return pane;
}

function manualRow(label: string, value: number, onChange: (value: number) => void): HTMLElement {
  const row = document.createElement('div');
  row.className = 'manual-row';
  const span = document.createElement('span');
  span.textContent = label;
  const input = document.createElement('input');
  input.type = 'number';
  input.min = '8';
  input.max = '92';
  input.value = String(value);
  input.addEventListener('change', () => {
    const v = Math.min(92, Math.max(8, Number(input.value) || value));
    onChange(v);
  });
  row.append(span, input);
  return row;
}

init();
