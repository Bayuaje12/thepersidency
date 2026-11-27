import type { SaveMeta, WorldState } from '../types/game';

const META_KEY = 'tp_save_meta_v1';
const LAST_KEY = 'tp_last_save_v1';
const STATE_PREFIX = 'tp_state_v1_';

export function loadSaveMeta(): SaveMeta[] {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SaveMeta[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMetaList(list: SaveMeta[]): void {
  localStorage.setItem(META_KEY, JSON.stringify(list));
}

export function getLastSaveId(): string | null {
  return localStorage.getItem(LAST_KEY);
}

export function setLastSaveId(id: string): void {
  localStorage.setItem(LAST_KEY, id);
}

export function saveWorldState(state: WorldState): void {
  localStorage.setItem(STATE_PREFIX + state.meta.id, JSON.stringify(state));
  const list = loadSaveMeta().filter((m) => m.id !== state.meta.id);
  list.unshift(state.meta);
  saveMetaList(list);
  setLastSaveId(state.meta.id);
}

export function loadWorldState(id: string): WorldState | null {
  try {
    const raw = localStorage.getItem(STATE_PREFIX + id);
    if (!raw) return null;
    return JSON.parse(raw) as WorldState;
  } catch {
    return null;
  }
}

export function deleteSave(id: string): void {
  localStorage.removeItem(STATE_PREFIX + id);
  const list = loadSaveMeta().filter((m) => m.id !== id);
  saveMetaList(list);
  if (getLastSaveId() === id) {
    localStorage.removeItem(LAST_KEY);
  }
}

export function renameSave(id: string, cityName: string): void {
  const list = loadSaveMeta().map((m) => (m.id === id ? { ...m, cityName, updatedAt: new Date().toISOString() } : m));
  saveMetaList(list);
  const state = loadWorldState(id);
  if (state) {
    state.meta.cityName = cityName;
    state.meta.updatedAt = new Date().toISOString();
    state.city.cityName = cityName;
    localStorage.setItem(STATE_PREFIX + id, JSON.stringify(state));
  }
}
