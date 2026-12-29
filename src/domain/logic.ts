/**
 * サイコロの純粋な計算（spec.md「出目の仕様」参照）。
 * 乱数源を引数で受け取り、テストでは決定的な値を渡せるようにする。
 */
import { FACE_OPTIONS, MAX_COUNT } from './types';

export interface RollResult {
  count: number;
  faces: number;
  rolls: number[];
  total: number;
  average: number;
  max: number;
  min: number;
}

/** 設定文字列が有効な個数（1〜MAX_COUNT）なら数値を、そうでなければ null。 */
export function parseCount(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const n = Number(value.trim());
  return n >= 1 && n <= MAX_COUNT ? n : null;
}

/** 設定文字列が面数の選択肢なら数値を、そうでなければ null。 */
export function parseFaces(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const n = Number(value.trim());
  return (FACE_OPTIONS as readonly number[]).includes(n) ? n : null;
}

/** 出目一覧から合計・平均・最大・最小をまとめる。空なら null。 */
export function summarize(count: number, faces: number, rolls: number[]): RollResult | null {
  if (rolls.length === 0) return null;
  const total = rolls.reduce((sum, roll) => sum + roll, 0);
  return {
    count,
    faces,
    rolls: [...rolls],
    total,
    average: total / rolls.length,
    max: Math.max(...rolls),
    min: Math.min(...rolls),
  };
}

/**
 * 個数・面数の設定でサイコロを振る。不正な設定は null。
 * random は [0, 1) を返す想定だが、1 以上や負数が来ても出目を 1〜faces に収める。
 */
export function rollDice(
  countValue: string,
  facesValue: string,
  random: () => number = Math.random,
): RollResult | null {
  const count = parseCount(countValue);
  const faces = parseFaces(facesValue);
  if (count === null || faces === null) return null;
  const rolls = Array.from({ length: count }, () => {
    const value = Math.floor(random() * faces) + 1;
    return Math.min(faces, Math.max(1, value));
  });
  return summarize(count, faces, rolls);
}

/** 「2d6」形式の表記。 */
export function formatNotation(result: RollResult): string {
  return `${result.count}d${result.faces}`;
}

/** 出目一覧を「3, 5」形式に整形する。 */
export function formatRolls(rolls: number[]): string {
  return rolls.join(', ');
}

/** 平均を小数1桁で整形する。 */
export function formatAverage(average: number): string {
  return average.toFixed(1);
}

/** 履歴1行の表示。 */
export function formatHistoryEntry(result: RollResult): string {
  return `${formatNotation(result)}: ${formatRolls(result.rolls)}（合計 ${result.total}）`;
}

/** 結果行をコピー用のテキスト（1行に「ラベル: 値」）に整形する。 */
export function formatResultText(rows: { label: string; value: string }[]): string {
  return rows.map((row) => `${row.label}: ${row.value}`).join('\n');
}

/** 履歴の合計の平均。履歴が空なら null。 */
export function historyTotalAverage(history: RollResult[]): number | null {
  if (history.length === 0) return null;
  return history.reduce((sum, entry) => sum + entry.total, 0) / history.length;
}

/** 履歴で合計が偶数だった回数。履歴が空なら0。 */
export function historyEvenTotalCount(history: RollResult[]): number {
  return history.filter((entry) => entry.total % 2 === 0).length;
}

/** 履歴の合計の最大。履歴が空なら null。 */
export function historyMaxTotal(history: RollResult[]): number | null {
  if (history.length === 0) return null;
  return Math.max(...history.map((entry) => entry.total));
}

/** 履歴の合計の最小。履歴が空なら null。 */
export function historyMinTotal(history: RollResult[]): number | null {
  if (history.length === 0) return null;
  return Math.min(...history.map((entry) => entry.total));
}

/** ぞろ目（2個以上で全ての出目が同じ）かどうか。1個以下はぞろ目として扱わない。 */
export function isAllSame(rolls: number[]): boolean {
  return rolls.length >= 2 && rolls.every((roll) => roll === rolls[0]);
}

/**
 * 履歴をCSV（ヘッダー＋1件1行、渡された順）に整形する。
 * 出目はカンマを含むため引用符で囲む。他の列は数値と表記のみで引用符・改行を含まない。
 */
export function formatHistoryCsv(history: RollResult[]): string {
  const rows = history.map(
    (entry) =>
      `${formatNotation(entry)},"${formatRolls(entry.rolls)}",${entry.total},${formatAverage(entry.average)},${entry.max},${entry.min}`,
  );
  return ['表記,出目,合計,平均,最大,最小', ...rows].join('\n');
}
