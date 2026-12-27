import { beforeEach, describe, expect, it } from 'vitest';
import { SCHEMA_VERSION, SETTINGS_KEY, loadSettings, saveSettings } from './storage';
import { defaultSettings } from './types';

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('保存がなければ初期値を返す', () => {
    expect(loadSettings()).toEqual(defaultSettings());
  });

  it('保存した設定を読み戻せる', () => {
    saveSettings({ count: '3', faces: '20' });
    expect(loadSettings()).toEqual({ count: '3', faces: '20' });
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as { version: number };
    expect(raw.version).toBe(SCHEMA_VERSION);
  });

  it('壊れたJSON・未知バージョンは初期値として扱う', () => {
    localStorage.setItem(SETTINGS_KEY, '{broken');
    expect(loadSettings()).toEqual(defaultSettings());
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: 99, settings: { count: '3', faces: '20' } }),
    );
    expect(loadSettings()).toEqual(defaultSettings());
  });

  it('形式の違う項目は初期値として読む', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, settings: { count: '99', faces: '5' } }),
    );
    expect(loadSettings()).toEqual(defaultSettings());
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, settings: { count: 3, faces: null } }),
    );
    expect(loadSettings()).toEqual(defaultSettings());
  });

  it('settings がオブジェクトでなければ初期値を返す', () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ version: SCHEMA_VERSION, settings: null }));
    expect(loadSettings()).toEqual(defaultSettings());
  });

  it('不正な設定を保存しても正規化される', () => {
    saveSettings({ count: '0', faces: '7' });
    expect(loadSettings()).toEqual(defaultSettings());
  });
});
