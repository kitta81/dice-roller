/** サイコロの設定。個数と面数は選択肢の文字列で持つ。 */
export interface DiceSettings {
  count: string;
  faces: string;
}

/** 面数の選択肢。 */
export const FACE_OPTIONS = [2, 3, 4, 6, 8, 10, 12, 20, 100] as const;

/** 面数プリセット（ワンタップで切り替える候補）。 */
export const FACE_PRESETS: readonly (typeof FACE_OPTIONS)[number][] = [6, 10, 20] as const;

/** 個数の上限。 */
export const MAX_COUNT = 20;

export const DEFAULT_SETTINGS: DiceSettings = { count: '2', faces: '6' };

/** 初期設定。 */
export function defaultSettings(): DiceSettings {
  return { ...DEFAULT_SETTINGS };
}
