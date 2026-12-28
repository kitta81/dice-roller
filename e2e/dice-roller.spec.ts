import { expect, test } from '@playwright/test';

test('タイトル表示とサイコロを振る操作ができる', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'サイコロツール' })).toBeVisible();
  await page.getByLabel('個数', { exact: true }).selectOption('3');
  await page.getByLabel('面数', { exact: true }).selectOption('20');
  await page.getByRole('button', { name: 'サイコロを振る' }).click();
  await expect(page.getByLabel('サイコロの結果', { exact: true })).toContainText('3d20');
  await expect(page.getByLabel('履歴一覧', { exact: true })).toContainText('3d20:');
});

test('設定が再読み込みしても残る', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('個数', { exact: true }).selectOption('5');
  await page.reload();
  await expect(page.getByLabel('個数', { exact: true })).toHaveValue('5');
});
