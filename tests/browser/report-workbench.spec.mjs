import {test, expect} from '@playwright/test';

for (const width of [390, 1280]) {
  test(`报表工作台在 ${width}px 完成筛选、目录导航和日期校验`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.goto('/foundations-v5-react/?report');
    await expect(page.getByRole('heading', {name:'经营报表工作台'})).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    const topNav = page.getByRole('navigation', {name:'报表导航'});
    const topNavTrigger = topNav.getByRole('button', {name:'工作台', exact:true});
    await topNavTrigger.click();
    const reportLink = page.getByRole('link', {name:'区域表现', exact:true}).last();
    await expect(reportLink).toBeVisible();
    const outline = page.getByRole('navigation', {name:'报告目录'});
    await reportLink.click();
    await expect(outline.getByRole('link', {name:'区域表现'})).toHaveAttribute('aria-current','location');
    await outline.getByRole('link', {name:'查询条件'}).focus();
    await page.keyboard.press('Enter');
    await expect(outline.getByRole('link', {name:'查询条件'})).toHaveAttribute('aria-current','location');

    const region = page.getByRole('button', {name:'统计区域'});
    await region.click();
    const selector = page.getByRole('dialog', {name:'统计区域'});
    const regionTree = selector.getByRole('tree', {name:'选择统计区域'});
    await regionTree.focus();
    await regionTree.press('End');
    await regionTree.press('Enter');
    await expect(page.getByRole('button', {name:'统计区域'})).toContainText('华南区');

    const form = page.getByRole('form', {name:'报表筛选'});
    const start = page.getByLabel('开始日期');
    const end = page.getByLabel('结束日期');
    await start.fill('2026-11-20');
    await expect(form).toContainText('结束日期应晚于或等于开始日期');
    await expect(start).toHaveAttribute('aria-invalid','true');
    await form.getByRole('button', {name:'运行报表'}).click();
    await expect(form.getByRole('status')).toHaveText('请修正日期范围后再运行报表');

    await start.fill('2026-11-01');
    await end.fill('2026-11-16');
    await page.getByLabel('报表业务日期').fill('2026-11-16');
    await page.getByLabel('统计截止时间').fill('10:30');
    await form.getByRole('button', {name:'运行报表'}).click();
    await expect(form.getByRole('status')).toContainText('筛选已应用：华南区');
    await expect(form.getByRole('status')).toContainText('2026-11-01 至 2026-11-16');
    const submitted = await form.evaluate(node => Array.from(new FormData(node)));
    expect(submitted).toContainEqual(['region','south']);
    expect(submitted).toContainEqual(['start-date','2026-11-01']);
    expect(submitted).toContainEqual(['end-date','2026-11-16']);
    expect(submitted).toContainEqual(['report-time','10:30']);

    const splitter = page.getByRole('separator', {name:'调整报表目录与内容宽度'});
    await expect(splitter).toHaveAttribute('aria-valuenow','28');
    await splitter.focus();
    await splitter.press('ArrowRight');
    await expect(splitter).toHaveAttribute('aria-valuenow','29');
    await splitter.press('Home');
    await expect(splitter).toHaveAttribute('aria-valuenow','20');
    await splitter.press('End');
    await expect(splitter).toHaveAttribute('aria-valuenow','42');
    const splitBounds = await splitter.boundingBox();
    expect(splitBounds).not.toBeNull();
    await page.mouse.move(splitBounds.x + splitBounds.width / 2, splitBounds.y + splitBounds.height / 2);
    await page.mouse.down();
    await page.mouse.move(width - 2, splitBounds.y + splitBounds.height / 2, {steps:6});
    await page.mouse.up();
    await expect(splitter).toHaveAttribute('aria-valuenow','42');
    await page.mouse.move(splitBounds.x + splitBounds.width / 2, splitBounds.y + splitBounds.height / 2);
    await page.mouse.down();
    await page.mouse.move(1, splitBounds.y + splitBounds.height / 2, {steps:6});
    await page.mouse.up();
    await expect(splitter).toHaveAttribute('aria-valuenow','20');
  });

  test(`报表工作台在 ${width}px 支持工作台操作和资料预览`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.goto('/foundations-v5-react/?report');

    const viewGroup = page.getByRole('toolbar', {name:'报表呈现方式'});
    const tableView = viewGroup.getByRole('button', {name:'表格'});
    const trendView = viewGroup.getByRole('button', {name:'趋势'});
    await tableView.focus();
    await page.keyboard.press('ArrowRight');
    await expect(trendView).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(trendView).toHaveAttribute('aria-pressed','true');
    await expect(page.getByRole('img', {name:'区域回款趋势预览'})).toBeVisible();
    await expect(page.getByText('已复核 · 华东区')).toBeVisible();

    const status = page.getByRole('status').first();
    const pin = page.getByRole('button', {name:'固定营收简报'});
    await pin.click();
    await expect(status).toHaveText('已固定营收简报');
    await page.getByRole('button', {name:'营收简报', exact:true}).click();
    await expect(status).toHaveText('已打开营收简报');
    await expect(page.getByText('已运行当前筛选条件')).toBeVisible();
    await page.getByRole('form', {name:'报表筛选'}).getByRole('button', {name:'运行报表'}).click();
    await expect(page.locator('[data-kind="checkbox"][data-state="true"]')).toBeVisible();
    await expect(page.locator('[data-kind="check"][data-state="true"]')).toBeVisible();

    const hoverTrigger = page.getByRole('button', {name:'偏差率口径'});
    await hoverTrigger.hover();
    await expect(page.getByText('偏差率按实际回款与目标回款的差额除以目标回款计算。')).toBeVisible();
    const periodTip = page.getByRole('button', {name:'统计周期说明'});
    await periodTip.click();
    await expect(page.getByText('统计周期使用所选业务日期范围，跨日到账按到账记录所属日期归集。')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(periodTip).toBeFocused();

    await expect(page.getByRole('timer')).toHaveText('00:00:52');
    await expect(page.locator('time[datetime="2026-11-16T01:15:00.000Z"]')).toBeVisible();
    const records = page.getByRole('list', {name:'关联报表记录'});
    await expect(records.getByRole('listitem')).toHaveCount(3);
    const snapshots = page.getByRole('group', {name:'关联快照'});
    const expandSnapshots = snapshots.getByRole('button', {name:/另有 \d+ 份快照/});
    await expect(expandSnapshots).toBeVisible();
    await expandSnapshots.click();
    const hiddenSnapshots = page.getByRole('group', {name:'折叠的报表快照'});
    const hiddenSnapshot = hiddenSnapshots.getByRole('button', {name:'月度目标进度 · 11 月 9 日'});
    await hiddenSnapshot.click();
    await expect(page.getByText('当前快照：月度目标进度 · 11 月 9 日')).toBeVisible();

    const thumbnail = page.getByRole('button', {name:'预览区域回款分布图'});
    await thumbnail.click();
    const lightbox = page.getByRole('dialog', {name:'报表附件'});
    await expect(lightbox.getByRole('img', {name:'区域回款分布图'})).toBeVisible();
    // 图片可见先于 peer 完成初始回焦；方向键只在浮层已接管焦点后发送。
    await expect.poll(()=>lightbox.evaluate(node=>node.contains(node.ownerDocument.activeElement))).toBe(true);
    await page.keyboard.press('ArrowLeft');
    await expect(lightbox.getByRole('img', {name:'华东区营收趋势图'})).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(lightbox.getByRole('img', {name:'区域回款分布图'})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(thumbnail).toBeFocused();
    await page.getByRole('button', {name:'移除华东区营收趋势图'}).click();
    await expect(page.getByRole('button', {name:'预览华东区营收趋势图'})).toHaveCount(0);
  });

  test(`报表工作台在 ${width}px 支持键盘和指针调整底部说明面板`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.goto('/foundations-v5-react/?report');
    const trigger = page.getByRole('button', {name:'打开筛选说明'});
    await trigger.click();
    const dialog = page.getByRole('dialog', {name:'筛选说明'});
    const handle = dialog.getByRole('slider', {name:'调整说明面板高度'});
    await expect(handle).toHaveAttribute('aria-valuenow','1');
    await handle.focus();
    await page.keyboard.press('ArrowUp');
    await expect(handle).toHaveAttribute('aria-valuenow','2');
    await page.keyboard.press('Home');
    await expect(handle).toHaveAttribute('aria-valuenow','1');
    const notes = dialog.getByRole('list', {name:'筛选说明条目'}).getByRole('listitem');
    const internalScroller = await dialog.evaluateHandle(element => Array.from(element.querySelectorAll('*')).find(candidate => {
      const style = getComputedStyle(candidate);
      return candidate.scrollHeight > candidate.clientHeight && ['auto','scroll'].includes(style.overflowY);
    }) ?? null);
    expect(await internalScroller.evaluate(element => element instanceof HTMLElement)).toBe(true);
    const initialScrollTop = await internalScroller.evaluate(element => element.scrollTop);
    const windowScrollY = await page.evaluate(() => window.scrollY);
    await notes.last().scrollIntoViewIfNeeded();
    const areaBounds = await internalScroller.asElement().boundingBox();
    const lastNoteBounds = await notes.last().boundingBox();
    expect(areaBounds).not.toBeNull();
    expect(lastNoteBounds).not.toBeNull();
    expect(lastNoteBounds.y).toBeGreaterThanOrEqual(areaBounds.y);
    expect(lastNoteBounds.y + lastNoteBounds.height).toBeLessThanOrEqual(areaBounds.y + areaBounds.height);
    expect(await internalScroller.evaluate(element => element.scrollTop)).toBeGreaterThan(initialScrollTop);
    expect(await page.evaluate(() => window.scrollY)).toBe(windowScrollY);

    const bounds = await handle.boundingBox();
    expect(bounds).not.toBeNull();
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width / 2, Math.max(0, bounds.y - 300), {steps:8});
    await page.mouse.up();
    await expect(handle).toHaveAttribute('aria-valuenow','2');
    await expect(dialog).toContainText('跨日数据');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  });
}
