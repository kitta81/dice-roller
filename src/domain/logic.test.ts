import { describe, expect, it } from 'vitest';
import {
  formatAverage,
  formatHistoryCsv,
  formatHistoryEntry,
  formatNotation,
  formatResultText,
  formatRolls,
  historyEvenTotalCount,
  historyMaxTotal,
  historyMinTotal,
  historyTotalAverage,
  isAllSame,
  parseCount,
  parseFaces,
  rollDice,
  summarize,
  type RollResult,
} from './logic';

describe('parseCount', () => {
  it('1〜20の整数を受け付ける', () => {
    expect(parseCount('1')).toBe(1);
    expect(parseCount('20')).toBe(20);
    expect(parseCount(' 3 ')).toBe(3);
  });
  it('範囲外・小数・空・文字は null', () => {
    expect(parseCount('0')).toBeNull();
    expect(parseCount('21')).toBeNull();
    expect(parseCount('1.5')).toBeNull();
    expect(parseCount('')).toBeNull();
    expect(parseCount('abc')).toBeNull();
    expect(parseCount('-1')).toBeNull();
  });
});

describe('parseFaces', () => {
  it('選択肢の面数を受け付ける', () => {
    for (const faces of [2, 3, 4, 6, 8, 10, 12, 20, 100]) {
      expect(parseFaces(String(faces))).toBe(faces);
    }
  });
  it('選択肢外は null', () => {
    expect(parseFaces('5')).toBeNull();
    expect(parseFaces('0')).toBeNull();
    expect(parseFaces('')).toBeNull();
    expect(parseFaces('d6')).toBeNull();
  });
});

describe('rollDice', () => {
  it('乱数に応じて出目・合計・平均・最大・最小を出す', () => {
    const values = [0, 0.5, 0.999];
    let index = 0;
    const result = rollDice('3', '6', () => values[index++]);
    expect(result).toEqual({
      count: 3,
      faces: 6,
      rolls: [1, 4, 6],
      total: 11,
      average: 11 / 3,
      max: 6,
      min: 1,
    });
  });
  it('1個・100面でも振れる', () => {
    expect(rollDice('1', '100', () => 0.42)?.rolls).toEqual([43]);
  });
  it('乱数が範囲外でも出目は1〜面数に収まる', () => {
    expect(rollDice('2', '6', () => 1)?.rolls).toEqual([6, 6]);
    expect(rollDice('2', '6', () => -0.5)?.rolls).toEqual([1, 1]);
  });
  it('不正な設定は null', () => {
    expect(rollDice('0', '6')).toBeNull();
    expect(rollDice('21', '6')).toBeNull();
    expect(rollDice('2', '5')).toBeNull();
    expect(rollDice('', '')).toBeNull();
  });
  it('既定の乱数でも出目は範囲内', () => {
    const result = rollDice('20', '20');
    expect(result?.rolls).toHaveLength(20);
    expect(result?.rolls.every((roll) => roll >= 1 && roll <= 20)).toBe(true);
    expect(result?.total).toBe(result?.rolls.reduce((a, b) => a + b, 0));
  });
});

describe('summarize', () => {
  it('空の出目は null', () => {
    expect(summarize(0, 6, [])).toBeNull();
  });
  it('元の配列を複製する', () => {
    const rolls = [2, 3];
    const result = summarize(2, 6, rolls);
    rolls.push(6);
    expect(result?.rolls).toEqual([2, 3]);
  });
});

describe('整形', () => {
  const result = summarize(2, 6, [3, 5]);
  it('表記・出目・平均・履歴行', () => {
    expect(result).not.toBeNull();
    if (!result) return;
    expect(formatNotation(result)).toBe('2d6');
    expect(formatRolls(result.rolls)).toBe('3, 5');
    expect(formatAverage(result.average)).toBe('4.0');
    expect(formatAverage(11 / 3)).toBe('3.7');
    expect(formatHistoryEntry(result)).toBe('2d6: 3, 5（合計 8）');
  });
  it('結果行をコピー用テキストにする', () => {
    expect(
      formatResultText([
        { label: '出目', value: '3, 5' },
        { label: '合計', value: '8' },
      ]),
    ).toBe('出目: 3, 5\n合計: 8');
    expect(formatResultText([])).toBe('');
  });
});

describe('historyTotalAverage', () => {
  it('履歴の合計の平均を返す', () => {
    const history = [summarize(2, 6, [6, 6]), summarize(2, 6, [1, 1])].filter(
      (entry) => entry !== null,
    );
    expect(historyTotalAverage(history)).toBe(7);
  });
  it('履歴が空なら null', () => {
    expect(historyTotalAverage([])).toBeNull();
  });
});

describe('isAllSame', () => {
  it('2個以上で全て同じ出目なら true', () => {
    expect(isAllSame([6, 6])).toBe(true);
    expect(isAllSame([3, 3, 3])).toBe(true);
  });
  it('異なる出目が混ざれば false', () => {
    expect(isAllSame([6, 5])).toBe(false);
    expect(isAllSame([3, 3, 4])).toBe(false);
  });
  it('1個以下では false（ぞろ目として扱わない）', () => {
    expect(isAllSame([6])).toBe(false);
    expect(isAllSame([])).toBe(false);
  });
});

describe('formatHistoryCsv', () => {
  it('ヘッダーと履歴行をCSVにする（出目は引用符で囲む）', () => {
    const history = [summarize(2, 6, [6, 6]), summarize(2, 6, [1, 6])].filter(
      (entry) => entry !== null,
    );
    expect(formatHistoryCsv(history)).toBe(
      '表記,出目,合計,平均,最大,最小\n2d6,"6, 6",12,6.0,6,6\n2d6,"1, 6",7,3.5,6,1',
    );
  });
  it('履歴が空ならヘッダーのみ', () => {
    expect(formatHistoryCsv([])).toBe('表記,出目,合計,平均,最大,最小');
  });
});

describe('historyEvenTotalCount', () => {
  it('履歴で合計が偶数だった回数を返す', () => {
    const history: RollResult[] = [
      { count: 2, faces: 6, rolls: [6, 6], total: 12, average: 6, max: 6, min: 6 },
      { count: 2, faces: 6, rolls: [1, 6], total: 7, average: 3.5, max: 6, min: 1 },
      { count: 2, faces: 6, rolls: [1, 1], total: 2, average: 1, max: 1, min: 1 },
    ];
    expect(historyEvenTotalCount(history)).toBe(2);
  });
  it('履歴が空なら0', () => {
    expect(historyEvenTotalCount([])).toBe(0);
  });
});

describe('historyMaxTotal', () => {
  it('履歴の合計の最大を返す', () => {
    const history: RollResult[] = [
      { count: 2, faces: 6, rolls: [6, 6], total: 12, average: 6, max: 6, min: 6 },
      { count: 2, faces: 6, rolls: [1, 1], total: 2, average: 1, max: 1, min: 1 },
    ];
    expect(historyMaxTotal(history)).toBe(12);
  });
  it('履歴が空なら null', () => {
    expect(historyMaxTotal([])).toBeNull();
  });
});

describe('historyMinTotal', () => {
  it('履歴の合計の最小を返す', () => {
    const history: RollResult[] = [
      { count: 2, faces: 6, rolls: [6, 6], total: 12, average: 6, max: 6, min: 6 },
      { count: 2, faces: 6, rolls: [1, 1], total: 2, average: 1, max: 1, min: 1 },
    ];
    expect(historyMinTotal(history)).toBe(2);
  });
  it('履歴が空なら null', () => {
    expect(historyMinTotal([])).toBeNull();
  });
});
