import Store from 'electron-store';
import { randomUUID } from 'node:crypto';
import type { Layout } from '../../shared/types';
import { createZonesForMode } from '../../shared/layoutMath';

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
    mode: 'quad',
    zones: createZonesForMode('quad')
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
