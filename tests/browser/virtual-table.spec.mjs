import { test, expect } from '@playwright/test';

test('two-axis table keeps focus and batches exactly the selected offscreen and visible records', async ({
  page,
}) => {
  await page.goto('/data-table-react/?virtual');
  const viewport = page.getByRole('region', { name: '采样记录表' });
  const table = viewport.getByRole('table'),
    first = table.getByRole('checkbox', { name: '选择记录 1', exact: true });
  await expect(table).toHaveAttribute('aria-rowcount', '1001');
  await expect(table).toHaveAttribute('aria-colcount', '53');
  await first.check();
  await first.focus();
  const toolbar = page.getByRole('group', { name: '批量操作' });
  await expect(toolbar).toContainText('已选 1 条');
  await viewport.evaluate((node) => node.scrollTo(node.scrollWidth, node.scrollHeight));
  const last = table.getByRole('row').filter({ has: page.getByText('1000 / 50', { exact: true }) });
  await expect(last).toBeVisible();
  await expect(first).toBeFocused();
  expect(await table.locator('tbody tr').count()).toBeLessThan(30);
  expect(await last.locator('td').count()).toBeLessThan(30);
  await viewport.evaluate((node) => (node.scrollLeft = 0));
  await table.getByRole('checkbox', { name: '选择记录 1000', exact: true }).check();
  await expect(toolbar).toContainText('已选 2 条');
  await toolbar.getByRole('button', { name: '标为已复核' }).click();
  await expect(toolbar).toBeHidden();
  await expect(table.getByRole('row').filter({ hasText: '记录 1000' })).toContainText('已复核');
  await viewport.evaluate((node) => node.scrollTo(0, 0));
  await expect(
    table.getByRole('row').filter({ has: page.getByRole('checkbox', { name: '选择记录 1', exact: true }) }),
  ).toContainText('已复核');
  await expect(
    table.getByRole('row').filter({ has: page.getByRole('checkbox', { name: '选择记录 2', exact: true }) }),
  ).toContainText('待复核');
});
