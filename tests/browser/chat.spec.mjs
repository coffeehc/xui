import { test, expect } from '@playwright/test';

test('public chat keeps the draft and copies exact code independently of syntax and selected line', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text) => {
          window.copiedCode = text;
        },
      },
    }),
  );
  await page.goto('/workspace-react/?tools&code');
  const input = page.getByRole('textbox', { name: 'Message draft' });
  await input.fill('test draft');
  const summary = page.getByRole('button', { name: /3 tool calls/ });
  await summary.click();
  await expect(page.getByText('Result unknown', { exact: true })).toBeVisible();
  await input.press('Shift+Enter');
  await expect(input).toHaveValue('test draft\n');
  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true });
  await expect(page.getByText('Sent: 0', { exact: true })).toBeVisible();
  await input.press('Enter');
  await expect(page.getByText('Sent: 1', { exact: true })).toBeVisible();
  await expect(input).toHaveValue('test draft\n');
  const code = page.locator('pre[aria-label="Tool result"]');
  await expect(code.locator('[data-highlighted="true"]')).toContainText('"result": "<ready>"');
  await expect(code.locator('[data-token="key"]')).toHaveCount(2);
  await page.getByRole('button', { name: '复制', exact: true }).click();
  await expect(page.getByText('已复制', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.copiedCode)).toBe(await code.textContent());
});
