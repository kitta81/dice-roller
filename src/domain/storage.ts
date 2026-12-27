import { parseCount, parseFaces } from './logic';
import { defaultSettings, type DiceSettings } from './types';

/**
 * サイコロの設定を localStorage に保存する（spec.md「保存仕様」参照）。
 * 出目・履歴は保存しない。
 */
export const SETTINGS_KEY = 'dice-roller-settings';
export const SCHEMA_VERSION = 1;

function normalizeSettings(value: unknown): DiceSettings {
  const fallback = defaultSettings();
  if (typeof value !== 'object' || value === null) return fallback;
  const record = value as Record<string, unknown>;
  return {
    count:
      typeof record.count === 'string' && parseCount(record.count) !== null
        ? record.count
        : fallback.count,
    faces:
      typeof record.faces === 'string' && parseFaces(record.faces) !== null
        ? record.faces
        : fallback.faces,
  };
}

export function loadSettings(): DiceSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings();
    const parsed = JSON.parse(raw) as { version?: unknown; settings?: unknown };
    if (parsed.version !== SCHEMA_VERSION) return defaultSettings();
    return normalizeSettings(parsed.settings);
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: DiceSettings): void {
  try {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, settings: normalizeSettings(settings) }),
    );
  } catch {
    // 保存できなくてもサイコロ自体は続けられるよう、例外は握りつぶす
  }
}
