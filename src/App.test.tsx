import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { SETTINGS_KEY } from './domain/storage';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('初期表示は未実施で、初期設定は2個・6面', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'サイコロツール' })).toBeInTheDocument();
    expect(screen.getByLabelText('個数')).toHaveValue('2');
    expect(screen.getByLabelText('面数')).toHaveValue('6');
    expect(screen.getByText(/まだ振っていません/)).toBeInTheDocument();
    expect(screen.getByText('履歴はまだありません。')).toBeInTheDocument();
    expect(screen.queryByText(/履歴の合計の平均/)).not.toBeInTheDocument();
    expect(screen.queryByText(/履歴の最大合計/)).not.toBeInTheDocument();
    expect(screen.queryByText(/履歴の最小合計/)).not.toBeInTheDocument();
    expect(screen.queryByText(/履歴で合計が偶数だった回数/)).not.toBeInTheDocument();
  });

  it('保存済みの設定を復元する', () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: 1, settings: { count: '3', faces: '20' } }),
    );
    render(<App />);
    expect(screen.getByLabelText('個数')).toHaveValue('3');
    expect(screen.getByLabelText('面数')).toHaveValue('20');
  });

  it('振ると出目一覧・合計・平均・最大・最小と履歴を表示する', async () => {
    const user = userEvent.setup();
    const values = [0, 0.999];
    let index = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => values[index++ % values.length]);
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    const result = screen.getByLabelText('サイコロの結果');
    expect(result).toHaveTextContent('2d6');
    expect(result).toHaveTextContent('1, 6');
    expect(result).toHaveTextContent('合計');
    expect(result).toHaveTextContent('7');
    expect(result).toHaveTextContent('3.5');
    expect(
      within(screen.getByLabelText('履歴一覧')).getByText('2d6: 1, 6（合計 7）'),
    ).toBeInTheDocument();
  });

  it('履歴の合計の平均を表示する', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    random.mockReturnValue(0.999);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    expect(screen.getByText('履歴の合計の平均: 7.0')).toBeInTheDocument();
  });

  it('履歴の最大合計を表示する', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    random.mockReturnValue(0.999);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    expect(screen.getByText('履歴の最大合計: 12')).toBeInTheDocument();
  });

  it('履歴の最小合計を表示する', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    random.mockReturnValue(0.999);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    expect(screen.getByText('履歴の最小合計: 2')).toBeInTheDocument();
  });

  it('面数プリセット（6／10／20面）で切り替えられる', async () => {
    const user = userEvent.setup();
    render(<App />);
    // 既定6面のプリセットが選択状態
    expect(screen.getByRole('button', { name: '6面' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: '10面' }));
    expect(screen.getByLabelText('面数')).toHaveValue('10');
    expect(screen.getByRole('button', { name: '10面' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '6面' })).toHaveAttribute('aria-pressed', 'false');
    await user.click(screen.getByRole('button', { name: '20面' }));
    expect(screen.getByLabelText('面数')).toHaveValue('20');
    // プリセット外の面数ではどれも選択状態にならない
    await user.selectOptions(screen.getByLabelText('面数'), '8');
    for (const name of ['6面', '10面', '20面']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
    }
  });

  it('履歴で合計が偶数だった回数を表示する', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    // 合計2（偶数）
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    expect(screen.getByText('履歴で合計が偶数だった回数: 1回')).toBeInTheDocument();
    // 合計7（奇数）では回数は増えない
    random.mockReturnValueOnce(0).mockReturnValueOnce(0.999);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    expect(screen.getByText('履歴で合計が偶数だった回数: 1回')).toBeInTheDocument();
    // 合計12（偶数）
    random.mockReturnValue(0.999);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    expect(screen.getByText('履歴で合計が偶数だった回数: 2回')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '履歴を消す' }));
    expect(screen.queryByText(/履歴で合計が偶数だった回数/)).not.toBeInTheDocument();
  });

  it('2個でぞろ目のとき表示し、そうでないときは表示しない', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.999);
    render(<App />);
    expect(screen.queryByText('ぞろ目です！')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    expect(screen.getByText('ぞろ目です！')).toBeInTheDocument();
    const values = [0, 0.999];
    let index = 0;
    random.mockImplementation(() => values[index++ % values.length]);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    expect(screen.queryByText('ぞろ目です！')).not.toBeInTheDocument();
  });

  it('1個のときはぞろ目を表示しない', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    render(<App />);
    await user.selectOptions(screen.getByLabelText('個数'), '1');
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    expect(screen.queryByText('ぞろ目です！')).not.toBeInTheDocument();
  });

  it('履歴をCSVでコピーできる', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...globalThis.navigator, clipboard: { writeText } });
    render(<App />);
    expect(screen.getByRole('button', { name: '履歴をCSVコピー' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    await user.click(screen.getByRole('button', { name: '履歴をCSVコピー' }));
    expect(writeText).toHaveBeenCalledWith(
      '表記,出目,合計,平均,最大,最小\n2d6,"6, 6",12,6.0,6,6',
    );
    expect(await screen.findByText('コピーしました')).toBeInTheDocument();
  });

  it('履歴CSVコピーが失敗した場合は失敗表示になる', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    vi.stubGlobal('navigator', { ...globalThis.navigator, clipboard: { writeText } });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    await user.click(screen.getByRole('button', { name: '履歴をCSVコピー' }));
    expect(await screen.findByText('コピーできませんでした')).toBeInTheDocument();
  });

  it('クリップボードが使えない場合は履歴CSVコピーも失敗表示になる', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.stubGlobal('navigator', { ...globalThis.navigator, clipboard: undefined });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    await user.click(screen.getByRole('button', { name: '履歴をCSVコピー' }));
    expect(await screen.findByText('コピーできませんでした')).toBeInTheDocument();
  });

  it('個数と面数を変えると保存され、その設定で振れる', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    render(<App />);
    await user.selectOptions(screen.getByLabelText('個数'), '1');
    await user.selectOptions(screen.getByLabelText('面数'), '20');
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as {
      settings: { count: string; faces: string };
    };
    expect(saved.settings).toEqual({ count: '1', faces: '20' });
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    expect(screen.getByLabelText('サイコロの結果')).toHaveTextContent('1d20');
    expect(screen.getByLabelText('サイコロの結果')).toHaveTextContent('11');
  });

  it('履歴は新しい順に並び、消せる', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    random.mockReturnValue(0.999);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    const items = within(screen.getByLabelText('履歴一覧')).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('2d6: 6, 6（合計 12）');
    expect(items[1]).toHaveTextContent('2d6: 1, 1（合計 2）');
    await user.click(screen.getByRole('button', { name: '履歴を消す' }));
    expect(screen.getByText('履歴はまだありません。')).toBeInTheDocument();
  });

  it('初期値に戻すボタンが働く', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ version: 1, settings: { count: '5', faces: '100' } }),
    );
    render(<App />);
    await user.click(screen.getByRole('button', { name: '初期値に戻す' }));
    expect(screen.getByLabelText('個数')).toHaveValue('2');
    expect(screen.getByLabelText('面数')).toHaveValue('6');
  });

  it('結果をコピーすると全行がクリップボードへ入り成功表示になる', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...globalThis.navigator, clipboard: { writeText } });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'サイコロを振る' }));
    await user.click(screen.getByRole('button', { name: /コピーボタン/ }));
    expect(await screen.findByText('コピーしました')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('出目: 1, 1'));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('合計: 2'));
  });

  it('クリップボードが使えない場合は失敗表示になる', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('navigator', { ...globalThis.navigator, clipboard: undefined });
    render(<App />);
    await user.click(screen.getByRole('button', { name: /コピーボタン/ }));
    expect(await screen.findByText('コピーできませんでした')).toBeInTheDocument();
  });

  it('クリップボード書き込みが失敗した場合も失敗表示になる', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    vi.stubGlobal('navigator', { ...globalThis.navigator, clipboard: { writeText } });
    render(<App />);
    await user.click(screen.getByRole('button', { name: /コピーボタン/ }));
    expect(await screen.findByText('コピーできませんでした')).toBeInTheDocument();
  });
});
