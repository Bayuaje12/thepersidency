import type { AppSettings } from '../types/game';

const KEY = 'tp_settings_v1';

export const defaultSettings: AppSettings = {
  language: 'id',
  reducedMotion: false,
  lowPerformance: false,
  uiScale: 1,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSettings;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...defaultSettings, ...parsed };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(KEY, JSON.stringify(settings));
}
