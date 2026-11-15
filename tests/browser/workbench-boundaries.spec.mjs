import {test,expect} from '@playwright/test';

test('范围日历按两次选择提交 ISO 日期，清空同时恢复必填校验',async ({page}) => {
  await page.goto('/foundations-v5-react/?report');
  const form = page.getByRole('form',{name:'报表筛选'});
  const trigger = form.getByRole('button',{name:'选择统计日期'});
  await trigger.click();
  const dialog = page.getByRole('dialog',{name:'选择统计日期'});
  await dialog.getByRole('gridcell',{name:'2026-11-10',exact:true}).click();
  await expect(page.locator('input[name="end-date"]')).toHaveValue('');
  await dialog.getByRole('gridcell',{name:'2026-11-06',exact:true}).click();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  const payload = () => form.evaluate(node => Object.fromEntries(new FormData(node)));
  expect(await payload()).toMatchObject({'start-date':'2026-11-06','end-date':'2026-11-10'});
  await form.getByRole('button',{name:'清空范围',exact:true}).click();
  expect(await payload()).toMatchObject({'start-date':'','end-date':''});
  expect(await form.locator('input[name="start-date"]').evaluate(input => input.validity.valueMissing)).toBe(true);
});
test('指针拖分割条会限制百分比，拖放后可继续使用键盘',async ({page}) => {
  await page.goto('/foundations-v5-react/?report');
  const handle = page.getByRole('separator',{name:'调整报表目录与内容宽度'});
  await handle.scrollIntoViewIfNeeded();
  const box = await handle.boundingBox();
  const y = box.y+Math.min(12,box.height/2);
  await page.mouse.move(box.x+box.width/2,y);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width/2+420,y,{steps:10});
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-valuenow','42');
  await handle.press('ArrowLeft'); await expect(handle).toHaveAttribute('aria-valuenow','41');
});

test.describe('触屏帮助',() => {
  test.use({hasTouch:true,viewport:{width:390,height:844}});
  test('点击固定帮助，再次点击收起',async ({page}) => {
    await page.goto('/foundations-v5-react/?report');
    const trigger=page.getByRole('button',{name:'统计周期说明'});
    await trigger.tap();
    const help=page.getByRole('dialog',{name:'统计周期说明'});
    await expect(help).toBeVisible();
    await trigger.tap();
    await expect(help).toBeHidden();
  });
});

test('卡片的静态区域激活主操作，次要按钮只执行自己的动作',async ({page}) => {
  await page.goto('/foundations-v5-react/?report');
  const card=page.getByRole('article').filter({has:page.getByRole('button',{name:'营收简报',exact:true})});
  const box=await card.boundingBox();
  await page.mouse.click(box.x+box.width-8,box.y+box.height-8);
  const result=page.getByRole('form',{name:'报表筛选'}).getByRole('status');
  await expect(result).toHaveText('已打开营收简报');
  await card.getByRole('button',{name:'固定营收简报'}).click();
  await expect(result).toHaveText('已固定营收简报');
});

test('顶栏菜单在桌面并排列出两组链接，窄屏保持两组可见',async ({page}) => {
  for (const width of [1280,390]) {
    await page.setViewportSize({width,height:850});
    await page.goto('/foundations-v5-react/?report');
    await page.getByRole('button',{name:'工作台',exact:true}).click();
    const columns=page.locator('.xui-mega-columns > div');
    await expect(columns).toHaveCount(2);
    const [a,b]=await Promise.all([columns.nth(0).boundingBox(),columns.nth(1).boundingBox()]);
    if (width === 1280) {
      expect(Math.abs(a.y-b.y)).toBeLessThan(2);
      expect(b.x).toBeGreaterThan(a.x);
    } else {
      expect(b.y).toBeGreaterThan(a.y);
      expect(b.x+b.width).toBeLessThanOrEqual(width);
    }
  }
});
