import {test, expect} from '@playwright/test';

for (const width of [390, 1280]) {
  test(`素材发布在 ${width}px 可维护标签、时长和投放渠道`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/foundations-v5-react/?assets');
    await expect(page.getByRole('heading', {name:'素材发布工作台'})).toBeVisible();

    const tags = page.getByRole('textbox', {name:'活动标签'});
    await tags.fill('短片预告');
    await tags.press('Enter');
    await expect(page.getByRole('button', {name:'移除 短片预告'})).toBeVisible();
    await tags.fill('短片预告');
    await tags.press('Enter');
    await expect(page.getByRole('button', {name:'移除 短片预告'})).toHaveCount(1);
    await tags.press('Backspace');
    await expect(page.getByRole('button', {name:'移除 短片预告'})).toHaveCount(0);
    await tags.fill('店铺主视觉');
    await tags.press(',');
    await expect(page.getByRole('button', {name:'移除 店铺主视觉'})).toBeVisible();

    await page.getByRole('spinbutton', {name:'短片时长 小时'}).fill('2');
    await page.getByRole('spinbutton', {name:'短片时长 分钟'}).fill('3');
    await page.getByRole('spinbutton', {name:'短片时长 秒'}).fill('4');
    await expect(page.getByText('当前时长：123 分 4 秒')).toBeVisible();

    await page.getByRole('button', {name:'投放渠道（2）'}).click();
    const tree = page.getByRole('dialog', {name:'投放渠道'});
    await tree.getByRole('checkbox', {name:'春季上新'}).check();
    const selected = page.getByLabel('投放渠道 已选');
    await expect(selected).toContainText('方图');
    await expect(selected).toContainText('竖版短片');
    await expect(selected).toContainText('横幅');
    await expect(tree.getByRole('checkbox', {name:'旧版入口'})).toBeDisabled();
    await tree.getByRole('button', {name:'完成选择'}).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`素材发布在 ${width}px 可排序清单并逐步巡检`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.goto('/foundations-v5-react/?assets');

    for (const title of ['信息流方图','竖版短片','店铺横幅','会员通知']) {
      await expect(page.getByRole('heading', {name:title})).toBeVisible();
    }
    const list = page.getByRole('list', {name:'发布确认步骤'});
    await expect(list.getByRole('listitem').nth(0)).toContainText('校对标题与落地页');
    const moveDown = page.getByRole('button', {name:'发布确认步骤 第 1 项下移'});
    await moveDown.focus();
    await page.keyboard.press('Enter');
    await expect(list.getByRole('listitem').nth(0)).toContainText('确认图片与音乐授权');
    await expect(page.getByRole('status').filter({hasText:'当前顺序：'})).toContainText('确认图片与音乐授权 → 校对标题与落地页');

    const launchTour = page.getByRole('button', {name:'开始发布巡检'});
    await launchTour.click();
    const tour = page.getByRole('dialog');
    await expect(tour.getByRole('heading', {name:'核对发布渠道'})).toBeVisible();
    await tour.getByRole('button', {name:'下一步'}).click();
    await expect(tour.getByRole('heading', {name:'复核封面版本'})).toBeVisible();
    await tour.getByRole('button', {name:'下一步'}).click();
    await expect(tour.getByRole('heading', {name:'完成授权确认'})).toBeVisible();
    await tour.getByRole('button', {name:'完成引导'}).click();
    await expect(tour).toHaveCount(0);
    await expect(launchTour).toBeFocused();
  });

  test(`素材发布在 ${width}px 支持封面对照、裁切导出和键盘签署`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.goto('/foundations-v5-react/?assets');

    const comparison = page.getByRole('slider', {name:'修订前后封面'});
    await comparison.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText('对照位置：49%')).toBeVisible();

    const cropWidth = page.getByRole('slider', {name:'封面裁切范围 宽度'});
    await cropWidth.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByText('裁切区域：79% × 72%')).toBeVisible();
    await page.getByRole('button', {name:'导出裁剪图片'}).click();
    await expect(page.getByText(/封面预览已导出为 PNG（\d+ 字节）。/)).toBeVisible();
    const downloadCrop = page.getByRole('link', {name:'下载导出的封面 PNG'});
    await expect(downloadCrop).toHaveAttribute('href', /^blob:/);
    await expect(downloadCrop).toHaveAttribute('download','春日甄选封面.png');
    await page.getByRole('button', {name:'清除导出预览'}).click();
    await expect(downloadCrop).toHaveCount(0);

    const signature = page.getByRole('group', {name:'发布授权签名',description:/使用指针书写/});
    await signature.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByText('已记录签名笔画：1')).toBeVisible();
    await page.getByRole('button', {name:'撤销笔画'}).click();
    await expect(page.getByText('已记录签名笔画：0')).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`素材发布在 ${width}px 显示具名媒体反馈并完成倒计时`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.goto('/foundations-v5-react/?assets');

    const audio = page.getByLabel('活动提示音预览');
    await expect(audio).toHaveAttribute('src', /^blob:/);
    await expect.poll(() => audio.evaluate(node => node.readyState),{timeout:5000}).toBeGreaterThanOrEqual(2);
    await expect.poll(() => audio.evaluate(node => node.duration),{timeout:5000}).toBeGreaterThan(0);
    await expect(page.getByRole('status').filter({hasText:'音频预览已就绪'})).toBeVisible();
    await page.getByRole('button', {name:'活动提示音预览 文字稿'}).click();
    await expect(page.getByText('提示音：春季活动开始。')).toBeVisible();

    const video = page.getByLabel('片头视频预览');
    await expect(page.getByText('视频加载失败，请更换来源或查看文字稿。')).toBeVisible();
    const originalSrc = await video.getAttribute('src');
    await page.getByRole('button', {name:'更换待核片头来源'}).click();
    await expect(video).not.toHaveAttribute('src', originalSrc);
    await expect(page.getByText('当前片头来源版本：2')).toBeVisible();
    await expect(page.getByText('视频加载失败，请更换来源或查看文字稿。')).toBeVisible();

    await page.getByRole('button', {name:'缩短演示时限'}).click();
    await expect(page.getByRole('status').filter({hasText:'发布窗口已到'})).toBeVisible({timeout:5000});
    await expect(page.getByRole('timer', {name:'上线倒计时'})).toHaveText('00:00:00');
  });
}

test('素材发布在窄屏完成指针签名，Chromium 另验真实触屏', async ({browser,browserName}) => {
  const context = await browser.newContext({viewport:{width:390,height:900},hasTouch:true});
  try {
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4173/foundations-v5-react/?assets');
    const signature = page.getByRole('group', {name:'发布授权签名',description:/使用指针书写/});
    await signature.scrollIntoViewIfNeeded();
    const bounds = await signature.boundingBox();
    expect(bounds).not.toBeNull();
    const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
    if(browserName==='chromium'){
      // CDP 仅用于 Chromium 的真实触屏；其他引擎使用真实指针序列。
      const session=await context.newCDPSession(page);
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x,y}]});
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:x+18,y:y+12}]});
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await session.detach();
    }else{
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+18,y+12,{steps:4});await page.mouse.up();
    }
    await expect(page.getByText('已记录签名笔画：1')).toBeVisible();
  } finally {
    await context.close();
  }
});
