import type { AppAssignment, LaunchableAppInfo, RunningWindowInfo } from '../../shared/types';

type Tab = 'running' | 'launch';

export function openAppPicker(
  zoneLabel: string,
  initialTab: Tab,
  onSelect: (assignment: AppAssignment) => void
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  const modal = document.createElement('div');
  modal.className = 'modal';

  const header = document.createElement('header');
  const title = document.createElement('strong');
  title.textContent = `Assign — ${zoneLabel}`;
  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  const runningTabBtn = document.createElement('button');
  runningTabBtn.textContent = 'Running';
  const launchTabBtn = document.createElement('button');
  launchTabBtn.textContent = 'Launch';
  tabs.append(runningTabBtn, launchTabBtn);
  header.append(title, tabs);

  const searchRow = document.createElement('div');
  searchRow.className = 'search';
  const searchInput = document.createElement('input');
  searchInput.placeholder = 'Search…';
  searchRow.appendChild(searchInput);

  const list = document.createElement('div');
  list.className = 'list';

  const footer = document.createElement('footer');
  const browseBtn = document.createElement('button');
  browseBtn.textContent = 'Browse for .exe…';
  const cancelBtn = document.createElement('button');
  cancelBtn.textContent = 'Cancel';
  footer.append(browseBtn, cancelBtn);

  modal.append(header, searchRow, list, footer);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  let activeTab: Tab = initialTab;
  let runningCache: RunningWindowInfo[] | null = null;
  let launchCache: LaunchableAppInfo[] | null = null;

  function close(): void {
    backdrop.remove();
  }

  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop) close();
  });
  cancelBtn.addEventListener('click', close);

  browseBtn.addEventListener('click', async () => {
    const picked = await window.screenSplit.apps.browseExe();
    if (!picked) return;
    onSelect({
      type: 'launch',
      exePath: picked.exePath,
      args: picked.args,
      displayName: picked.displayName
    });
    close();
  });

  function renderEmpty(message: string): void {
    list.innerHTML = '';
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = message;
    list.appendChild(empty);
  }

  function renderRunning(filter: string): void {
    if (!runningCache) {
      renderEmpty('Loading running windows…');
      window.screenSplit.windows.listRunning().then((windows) => {
        runningCache = windows;
        if (activeTab === 'running') renderRunning(searchInput.value);
      });
      return;
    }

    const items = runningCache.filter((w) =>
      w.title.toLowerCase().includes(filter.toLowerCase())
    );

    list.innerHTML = '';
    if (items.length === 0) {
      renderEmpty('No matching running windows.');
      return;
    }

    for (const win of items) {
      const row = document.createElement('div');
      row.className = 'item';
      if (win.iconDataUrl) {
        const img = document.createElement('img');
        img.src = win.iconDataUrl;
        row.appendChild(img);
      }
      const label = document.createElement('span');
      label.textContent = win.title;
      row.appendChild(label);
      row.addEventListener('click', () => {
        onSelect({ type: 'running', exePath: win.exePath, titleHint: win.title });
        close();
      });
      list.appendChild(row);
    }
  }

  function renderLaunch(filter: string): void {
    if (!launchCache) {
      renderEmpty('Scanning Start Menu…');
      window.screenSplit.apps.listLaunchable().then((apps) => {
        launchCache = apps;
        if (activeTab === 'launch') renderLaunch(searchInput.value);
      });
      return;
    }

    const items = launchCache.filter((a) =>
      a.displayName.toLowerCase().includes(filter.toLowerCase())
    );

    list.innerHTML = '';
    if (items.length === 0) {
      renderEmpty(
        launchCache.length === 0
          ? 'No Start Menu shortcuts found. Use "Browse for .exe…" below.'
          : 'No matching apps.'
      );
      return;
    }

    for (const appInfo of items) {
      const row = document.createElement('div');
      row.className = 'item';
      if (appInfo.iconDataUrl) {
        const img = document.createElement('img');
        img.src = appInfo.iconDataUrl;
        row.appendChild(img);
      }
      const label = document.createElement('span');
      label.textContent = appInfo.displayName;
      row.appendChild(label);
      row.addEventListener('click', () => {
        onSelect({
          type: 'launch',
          exePath: appInfo.exePath,
          args: appInfo.args,
          displayName: appInfo.displayName
        });
        close();
      });
      list.appendChild(row);
    }
  }

  function renderActiveTab(): void {
    runningTabBtn.classList.toggle('active', activeTab === 'running');
    launchTabBtn.classList.toggle('active', activeTab === 'launch');
    if (activeTab === 'running') renderRunning(searchInput.value);
    else renderLaunch(searchInput.value);
  }

  runningTabBtn.addEventListener('click', () => {
    activeTab = 'running';
    renderActiveTab();
  });
  launchTabBtn.addEventListener('click', () => {
    activeTab = 'launch';
    renderActiveTab();
  });
  searchInput.addEventListener('input', () => renderActiveTab());

  renderActiveTab();
  searchInput.focus();
}
