import {test, expect} from '@playwright/test';

for (const width of [390, 1280]) {
  test(`内容审核在 ${width}px 支持分级选择、协作分派和键盘录入`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/foundations-v5-react/?review');
    await expect(page.getByRole('heading', {name:'内容审核工作台'})).toBeVisible();

    await page.getByRole('combobox', {name:'内容分类 1'}).selectOption('editorial');
    await page.getByRole('combobox', {name:'内容分类 2'}).selectOption('feature');
    await expect(page.getByText('当前分类：专题文章')).toBeVisible();

    const transfer = page.getByRole('group', {name:'协作审核人'});
    const search = transfer.getByRole('searchbox', {name:'筛选可选'});
    await search.fill('袁澄');
    await transfer.getByRole('checkbox', {name:'袁澄 · 频道编辑'}).check();
    await search.fill('周桐');
    const addReviewer = transfer.getByRole('button', {name:'添加到已选'});
    await expect(addReviewer).toBeEnabled();
    await addReviewer.click();
    await expect(page.getByText(/已分派：.*袁澄/)).toBeVisible();

    await page.getByRole('button', {name:'稿件标记色 #8f3d37'}).click();
    await expect(page.getByText('当前标记色：#8f3d37')).toBeVisible();
    const score = page.getByRole('radio', {name:'3 / 5'});
    await score.focus();
    await score.press('ArrowRight');
    await expect(page.getByRole('radio', {name:'4 / 5'})).toBeChecked();
    await expect(page.getByText('完整度评分：4 / 5')).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', {name:'编辑稿件标题'})).toBeFocused();
    const otp = page.getByLabel('复核确认码');
    await page.keyboard.press('Tab');
    await expect(otp).toBeFocused();
    const firstOtpSlot = otp.locator('..').getByText('·').first();
    const slotBounds = await firstOtpSlot.boundingBox();
    expect(slotBounds).not.toBeNull();
    await page.mouse.click(slotBounds.x + slotBounds.width / 2, slotBounds.y + slotBounds.height / 2);
    await expect(otp).toBeFocused();
    await otp.fill('246810');
    await expect(page.getByRole('status').filter({hasText:'确认码已完整输入'})).toBeVisible();
    await expect(page.getByText('确认码位数：6 / 6')).toBeVisible();

    await page.getByRole('button', {name:'编辑稿件标题'}).click();
    const titleEditor = page.getByRole('textbox', {name:'稿件标题'});
    await titleEditor.fill('春季消费观察：复核版');
    await titleEditor.press('Enter');
    const editTitle = page.getByRole('button', {name:'编辑稿件标题'});
    await expect(editTitle).toHaveText('春季消费观察：复核版');
    await expect(editTitle).toBeFocused();

    const opinion = page.getByRole('textbox', {name:'复核意见'});
    await opinion.fill('@');
    await opinion.press('ArrowDown');
    await opinion.press('Enter');
    await expect(page.getByText(/意见草稿：@孙晴/)).toBeVisible();
  });

  test(`内容审核在 ${width}px 支持队列操作、分页和移动导航`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.goto('/foundations-v5-react/?review');

    const nav = page.getByRole('navigation', {name:'审核工作区导航'});
    await expect(nav.getByRole('link', {name:'待审队列'})).toHaveAttribute('aria-current','page');

    const paging = page.getByRole('region', {name:'稿件审查分页'});
    await paging.getByRole('button', {name:'稿件审查分页 下一页'}).click();
    await expect(page.getByText('当前检查页：事实核查')).toBeVisible();
    await paging.getByRole('button', {name:'稿件审查分页 上一页'}).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('当前检查页：赞助标注')).toBeVisible();
    const pageScroller = paging.getByRole('group', {name:'赞助标注'}).locator('..');
    await pageScroller.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText('当前检查页：事实核查')).toBeVisible();

    const currentItem = page.getByRole('article', {name:'当前待审稿件'});
    const bounds = await currentItem.boundingBox();
    expect(bounds).not.toBeNull();
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width / 2 - 72, bounds.y + bounds.height / 2, {steps:5});
    await page.mouse.up();
    const actionTrigger = page.getByRole('button', {name:'春季消费观察稿件 01 操作'});
    await expect(actionTrigger).toHaveAttribute('aria-expanded','true');
    await page.getByRole('button', {name:'通过本稿'}).click();
    await expect(page.getByRole('status').filter({hasText:'已通过：春季消费观察稿件 01'})).toBeVisible();
    await expect(actionTrigger).toHaveAttribute('aria-expanded','false');

    await nav.getByRole('link', {name:'稿件编辑'}).click();
    await expect(nav.getByRole('link', {name:'稿件编辑'})).toHaveAttribute('aria-current','page');
    await expect(page.getByRole('region', {name:'稿件编辑与分派'})).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`内容审核在 ${width}px 呈现可核查来源、意见和附件`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.goto('/foundations-v5-react/?review');
    const evidence = page.getByRole('region', {name:'证据与历史记录'});
    await expect(evidence.getByRole('heading', {name:'数据来源与计算口径'})).toBeVisible();
    const tableRegion = evidence.getByRole('region', {name:'稿件来源摘要'});
    const table = tableRegion.getByRole('table');
    await expect(table.getByRole('columnheader')).toHaveText(['归因字段','本季样例值','上季样例值']);
    await expect(evidence.getByRole('link', {name:'原始调查报告'})).toHaveAttribute('href','https://research.example.invalid/spring-report');
    await expect(evidence.getByText('export const growthRate = (current - previous) / previous;')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await expect(evidence.locator('mark')).toHaveText(['18%','保证收益']);
    await evidence.getByRole('button', {name:'展开完整摘要'}).click();
    await expect(evidence).toContainText('再确认封面文案符合发布规范。');
    await evidence.getByRole('button', {name:'收起摘要'}).click();
    await expect(evidence.getByRole('list', {name:'稿件审核时间线'}).getByRole('listitem')).toHaveCount(3);
    await expect(evidence.getByRole('article', {name:'孙晴'})).toContainText('请补上增长数据的原始报告链接');
    await expect(page.getByRole('heading', {name:'需要补充来源说明'})).toBeVisible();
    await expect(evidence.getByRole('separator', {name:'审核过程'})).toBeVisible();

    const tags = evidence.getByRole('group', {name:'稿件主题标签'});
    await tags.getByRole('button', {name:'移除主题标签 待核来源'}).click();
    await expect(tags.getByText('待核来源')).toHaveCount(0);
    const file = evidence.getByRole('article', {name:'春季消费调查来源.pdf'});
    await file.getByRole('button', {name:'移除来源附件 春季消费调查来源.pdf'}).click();
    await expect(file).toHaveCount(0);
  });

  test(`内容审核在 ${width}px 可浏览虚拟意见并继续载入队列`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/foundations-v5-react/?review');

    const virtualRegion = page.getByRole('region', {name:'最近审核意见'});
    const virtualList = virtualRegion.getByRole('list', {name:'最近审核意见'});
    // 行集合在容器测量后建立，等待实际首行而非假定导航返回时已经测量。
    await expect(virtualList.getByRole('listitem').first()).toBeVisible();
    const initialRows = await virtualList.getByRole('listitem').count();
    expect(initialRows).toBeGreaterThan(0);
    expect(initialRows).toBeLessThan(120);
    await virtualList.evaluate(node => node.scrollTo({top:node.scrollHeight, behavior:'instant'}));
    const finalOpinion = virtualList.getByRole('listitem').filter({hasText:'审核意见 120：请对照来源页确认数据口径。'});
    await expect(finalOpinion).toBeVisible();
    await expect(finalOpinion).toHaveAttribute('aria-posinset','120');

    const queueScroll = page.getByRole('region', {name:'更多待审稿件'});
    const loadedCount = page.getByText(/已载入 \d+ 篇待审稿件/);
    await expect(loadedCount).toBeVisible();
    await queueScroll.scrollIntoViewIfNeeded();
    await queueScroll.evaluate(node => node.scrollTo({top:node.scrollHeight, behavior:'instant'}));
    await expect.poll(async () => Number((await loadedCount.textContent()).match(/\d+/)?.[0] ?? 0)).toBeGreaterThan(8);
    const backToTop = page.getByRole('button', {name:'返回待审稿件顶部'});
    await expect(backToTop).toBeVisible();
    await backToTop.click();
    await expect.poll(() => queueScroll.evaluate(node => node.scrollTop)).toBe(0);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
