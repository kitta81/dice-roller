import {
  Button,
  Card,
  Container,
  Group,
  List,
  MantineProvider,
  NativeSelect,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useEffect, useState } from 'react';
import { ResultCard } from './components/ResultCard';
import {
  formatAverage,
  formatHistoryCsv,
  formatHistoryEntry,
  formatNotation,
  formatRolls,
  historyEvenTotalCount,
  historyMaxTotal,
  historyMinTotal,
  historyTotalAverage,
  isAllSame,
  rollDice,
  type RollResult,
} from './domain/logic';
import { loadSettings, saveSettings } from './domain/storage';
import {
  FACE_OPTIONS,
  FACE_PRESETS,
  MAX_COUNT,
  defaultSettings,
  type DiceSettings,
} from './domain/types';

const HISTORY_LIMIT = 10;

export default function App() {
  const [settings, setSettings] = useState<DiceSettings>(() => loadSettings());
  const [result, setResult] = useState<RollResult | null>(null);
  const [history, setHistory] = useState<RollResult[]>([]);
  const historyAverage = historyTotalAverage(history);
  const historyMax = historyMaxTotal(history);
  const historyMin = historyMinTotal(history);
  const [historyCopyState, setHistoryCopyState] = useState<'idle' | 'done' | 'failed'>('idle');
  const [prevHistoryCsv, setPrevHistoryCsv] = useState(() => formatHistoryCsv(history));
  const historyCsv = formatHistoryCsv(history);
  if (historyCsv !== prevHistoryCsv) {
    setPrevHistoryCsv(historyCsv);
    setHistoryCopyState('idle');
  }

  async function copyHistoryCsv() {
    if (!navigator.clipboard) {
      setHistoryCopyState('failed');
      return;
    }
    try {
      await navigator.clipboard.writeText(historyCsv);
      setHistoryCopyState('done');
    } catch {
      setHistoryCopyState('failed');
    }
  }

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  function update(key: keyof DiceSettings) {
    return (event: React.ChangeEvent<HTMLSelectElement>) => {
      const value = event.currentTarget.value;
      setSettings((prev) => ({ ...prev, [key]: value }));
    };
  }

  function roll() {
    const next = rollDice(settings.count, settings.faces);
    if (!next) return;
    setResult(next);
    setHistory((prev) => [next, ...prev].slice(0, HISTORY_LIMIT));
  }

  return (
    <MantineProvider defaultColorScheme="auto">
      <Container size="sm" py="xl">
        <Stack gap="lg">
          <div>
            <Title order={1}>サイコロツール</Title>
            <Text c="dimmed">
              個数と面数を選んでサイコロを振り、出目の一覧と合計を表示します。設定はブラウザの
              localStorage に保存され、再訪時に復元されます。出目と履歴は保存しません。
            </Text>
          </div>

          <Card withBorder padding="lg">
            <Stack gap="md">
              <Title order={2} size="h4">
                個数と面数
              </Title>
              <Group grow>
                <NativeSelect
                  id="dice-count"
                  label="個数"
                  aria-label="個数"
                  value={settings.count}
                  onChange={update('count')}
                  data={Array.from({ length: MAX_COUNT }, (_, i) => ({
                    value: String(i + 1),
                    label: `${i + 1}個`,
                  }))}
                />
                <NativeSelect
                  id="dice-faces"
                  label="面数"
                  aria-label="面数"
                  value={settings.faces}
                  onChange={update('faces')}
                  data={FACE_OPTIONS.map((faces) => ({
                    value: String(faces),
                    label: `${faces}面`,
                  }))}
                />
              </Group>
              <Group gap="xs" role="group" aria-label="面数プリセット">
                {FACE_PRESETS.map((faces) => (
                  <Button
                    key={faces}
                    variant={settings.faces === String(faces) ? 'filled' : 'default'}
                    size="sm"
                    aria-pressed={settings.faces === String(faces)}
                    onClick={() => setSettings((prev) => ({ ...prev, faces: String(faces) }))}
                  >
                    {faces}面
                  </Button>
                ))}
              </Group>
              <Button onClick={roll}>サイコロを振る</Button>
              <ResultCard
                copyable
                label="サイコロの結果"
                rows={[
                  {
                    label: '表記',
                    value: result ? formatNotation(result) : '—',
                  },
                  {
                    label: '出目',
                    value: result ? formatRolls(result.rolls) : '—',
                    emphasized: true,
                  },
                  {
                    label: '合計',
                    value: result ? String(result.total) : '—',
                    emphasized: true,
                  },
                  {
                    label: '平均',
                    value: result ? formatAverage(result.average) : '—',
                  },
                  {
                    label: '最大',
                    value: result ? String(result.max) : '—',
                  },
                  {
                    label: '最小',
                    value: result ? String(result.min) : '—',
                  },
                ]}
              />
              {result && isAllSame(result.rolls) && (
                <Text fw={700} aria-live="polite">
                  ぞろ目です！
                </Text>
              )}
              {!result && (
                <Text c="dimmed" size="sm">
                  まだ振っていません。「サイコロを振る」を押してください。
                </Text>
              )}
            </Stack>
          </Card>

          <Card withBorder padding="lg">
            <Stack gap="md">
              <Group justify="space-between">
                <Title order={2} size="h4">
                  履歴（直近{HISTORY_LIMIT}回）
                </Title>
                <Group gap="xs">
                  <Button
                    variant="default"
                    size="sm"
                    disabled={history.length === 0}
                    onClick={() => void copyHistoryCsv()}
                  >
                    {historyCopyState === 'done'
                      ? 'コピーしました'
                      : historyCopyState === 'failed'
                        ? 'コピーできませんでした'
                        : '履歴をCSVコピー'}
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    disabled={history.length === 0}
                    onClick={() => setHistory([])}
                  >
                    履歴を消す
                  </Button>
                </Group>
              </Group>
              {historyAverage !== null && (
                <Text size="sm">履歴の合計の平均: {formatAverage(historyAverage)}</Text>
              )}
              {historyMax !== null && <Text size="sm">履歴の最大合計: {historyMax}</Text>}
              {historyMin !== null && <Text size="sm">履歴の最小合計: {historyMin}</Text>}
              {history.length > 0 && (
                <Text size="sm">
                  {`履歴で合計が偶数だった回数: ${historyEvenTotalCount(history)}回`}
                </Text>
              )}
              {history.length === 0 ? (
                <Text c="dimmed" size="sm">
                  履歴はまだありません。
                </Text>
              ) : (
                <List aria-label="履歴一覧">
                  {history.map((entry, index) => (
                    <List.Item key={`${index}-${formatHistoryEntry(entry)}`}>
                      {formatHistoryEntry(entry)}
                    </List.Item>
                  ))}
                </List>
              )}
            </Stack>
          </Card>

          <Button variant="default" onClick={() => setSettings(defaultSettings())}>
            初期値に戻す
          </Button>
        </Stack>
      </Container>
    </MantineProvider>
  );
}
