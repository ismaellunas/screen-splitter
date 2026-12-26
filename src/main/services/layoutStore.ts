import Store from 'electron-store';
import { randomUUID } from 'node:crypto';
import type { Layout, Zone } from '../../shared/types';

interface StoreSchema {
  profiles: Layout[];
  activeProfileId: string | null;
}

const store = new Store<StoreSchema>({
  name: 'layouts',
  defaults: {
    profiles: [],
    activeProfileId: null
  }
});

function defaultZones(): Zone[] {
  return [
    { id: randomUUID(), rect: { x: 0, y: 0, width: 0.5, height: 0.5 }, assignment: null },
    { id: randomUUID(), rect: { x: 0.5, y: 0, width: 0.5, height: 0.5 }, assignment: null },
    { id: randomUUID(), rect: { x: 0, y: 0.5, width: 0.5, height: 0.5 }, assignment: null },
    { id: randomUUID(), rect: { x: 0.5, y: 0.5, width: 0.5, height: 0.5 }, assignment: null }
  ];
}

export function getProfiles(): Layout[] {
  return store.get('profiles');
}

export function getActiveProfile(): Layout {
  const profiles = store.get('profiles');
  const activeId = store.get('activeProfileId');
  const found = profiles.find((p) => p.id === activeId);
  if (found) return found;

  const fresh: Layout = {
    id: randomUUID(),
    name: 'Default',
    displayId: null,
    zones: defaultZones()
  };
  store.set('profiles', [...profiles, fresh]);
  store.set('activeProfileId', fresh.id);
  return fresh;
}

export function saveProfile(layout: Layout): void {
  const profiles = store.get('profiles');
  const idx = profiles.findIndex((p) => p.id === layout.id);
  if (idx >= 0) {
    profiles[idx] = layout;
  } else {
    profiles.push(layout);
  }
  store.set('profiles', profiles);
  store.set('activeProfileId', layout.id);
}

export function saveProfileAs(name: string, source: Layout): Layout {
  const copy: Layout = { ...source, id: randomUUID(), name };
  const profiles = store.get('profiles');
  store.set('profiles', [...profiles, copy]);
  store.set('activeProfileId', copy.id);
  return copy;
}

export function setActiveProfile(id: string): void {
  store.set('activeProfileId', id);
}

export function deleteProfile(id: string): void {
  const profiles = store.get('profiles').filter((p) => p.id !== id);
  store.set('profiles', profiles);
  if (store.get('activeProfileId') === id) {
    store.set('activeProfileId', profiles[0]?.id ?? null);
  }
}
