import {test,expect} from '@playwright/test';

for (const width of [390,1280]) {
  test(`配置发布工作台在 ${width}px 展示完整草稿与发布任务`,async ({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/foundations-v5-react/?config');
    await expect(page.getByRole('heading',{name:'配置发布工作台'})).toBeVisible();
    await expect(page.getByRole('form',{name:'配置发布草稿'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'配置变更复核'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'发布入口与编号'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'发布任务'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'发布消息'})).toBeVisible();
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

test('发布校验步骤可增加、移除并把焦点带到后续行',async ({page})=>{
  await page.goto('/foundations-v5-react/?config');
  const repeater=page.getByRole('group',{name:'预发布校验步骤'});
  await expect(repeater.getByRole('group')).toHaveCount(2);
  await repeater.getByRole('button',{name:'新增预发布校验步骤'}).click();
  await expect(repeater.getByRole('group')).toHaveCount(3);
  const third=repeater.getByRole('group',{name:'预发布校验步骤 第 3 项'});
  await expect(third.getByLabel('校验步骤 3')).toBeFocused();
  await third.getByRole('button',{name:'删除预发布校验步骤第 3 项'}).click();
  await expect(repeater.getByRole('group')).toHaveCount(2);
  await expect(repeater.getByRole('group',{name:'预发布校验步骤 第 2 项'})).toBeFocused();
});

test('环境键名校验阻止重复键提交，修正后提交含ID的行数组',async ({page})=>{
  await page.goto('/foundations-v5-react/?config');
  const form=page.getByRole('form',{name:'配置发布草稿'});
  const firstKey=page.getByRole('textbox',{name:'发布环境变量 键 1'});
  const secondKey=page.getByRole('textbox',{name:'发布环境变量 键 2'});
  await secondKey.fill('PUBLIC_PATH');
  await expect.poll(()=>form.evaluate(node=>node.checkValidity())).toBe(false);
  await form.getByRole('button',{name:'提交发布草稿'}).click();
  await expect(page.getByRole('status',{name:'发布草稿状态'})).toHaveText('尚未提交发布草稿');
  await expect(secondKey).toHaveAttribute('aria-invalid','true');

  await secondKey.fill('RELEASE_CHANNEL');
  await expect.poll(()=>form.evaluate(node=>node.checkValidity())).toBe(true);
  await form.getByRole('button',{name:'提交发布草稿'}).click();
  await expect(page.getByRole('status',{name:'发布草稿状态'})).toContainText('发布草稿已提交：spring-campaign，渠道 staging');
  const rows=JSON.parse(await form.locator('input[name="environment"]').inputValue());
  expect(rows).toEqual([
    {id:'env-1',key:'PUBLIC_PATH',value:'/spring'},
    {id:'env-2',key:'RELEASE_CHANNEL',value:'staging'},
  ]);
  await expect(firstKey).toHaveValue('PUBLIC_PATH');
});

test('JSON草稿保留解析错误，格式化和显式应用后可提交',async ({page})=>{
  await page.goto('/foundations-v5-react/?config');
  const form=page.getByRole('form',{name:'配置发布草稿'});
  const json=page.getByRole('textbox',{name:'发布配置 JSON'});
  await json.fill('{"channel": }');
  await expect(json).toHaveAttribute('aria-invalid','true');
  await expect.poll(()=>form.evaluate(node=>node.checkValidity())).toBe(false);
  await form.getByRole('button',{name:'提交发布草稿'}).click();
  await expect(page.getByRole('status',{name:'发布草稿状态'})).toHaveText('尚未提交发布草稿');

  await json.fill('{"name":"spring-campaign","channel":"staging"}');
  await form.getByRole('button',{name:'格式化 JSON'}).click();
  await expect(json).toHaveValue(/\n  "channel": "staging"/);
  await form.getByRole('button',{name:'应用 JSON'}).click();
  await expect(page.getByRole('status',{name:'JSON 应用状态'})).toContainText('"channel":"staging"');
  await form.getByRole('button',{name:'提交发布草稿'}).click();
  await expect(page.getByRole('status',{name:'发布草稿状态'})).toContainText('发布草稿已提交：spring-campaign，渠道 staging');
  const submittedConfig=await form.locator('textarea[name="release-config"]').inputValue();
  expect(JSON.parse(submittedConfig)).toEqual({name:'spring-campaign',channel:'staging'});
  await expect.poll(()=>form.evaluate(node=>node.checkValidity())).toBe(true);
});

test('配置差异按行展示旧新行号与增删内容',async ({page})=>{
  await page.goto('/foundations-v5-react/?config');
  const diff=page.getByRole('region',{name:'候选版本配置差异'});
  await expect(diff).toBeVisible();
  await expect(page.getByText('新增 3 行，删除 3 行')).toBeVisible();
  const removed=diff.locator('tr[data-diff-kind="removed"]');
  const added=diff.locator('tr[data-diff-kind="added"]');
  await expect(removed).toHaveCount(3);
  await expect(added).toHaveCount(3);
  await expect(removed.first().locator('td').nth(0)).toHaveText(/^[1-9]\d*$/);
  await expect(removed.first().locator('td').nth(1)).toBeEmpty();
  await expect(added.first().locator('td').nth(0)).toBeEmpty();
  await expect(added.first().locator('td').nth(1)).toHaveText(/^[1-9]\d*$/);
  await expect(diff).toContainText('"channel": "preview"');
  await expect(diff).toContainText('"channel": "staging"');
});

test('预览入口二维码与发布单条码由页面本地生成',async ({page})=>{
  await page.goto('/foundations-v5-react/?config');
  const qr=page.getByRole('img',{name:'春季活动预览入口二维码'});
  const barcode=page.getByRole('region',{name:'配置发布单号条码'}).getByRole('img',{name:'配置发布单号条码'});
  await expect(qr).toBeVisible();
  await expect(barcode).toBeVisible();
  await expect(qr).toHaveAttribute('src',/^data:image\/svg\+xml,/);
  await expect(barcode).toHaveAttribute('src',/^data:image\/svg\+xml,/);
  await expect(page.getByText('CFG-2026-0419',{exact:true})).toBeVisible();
});

test('看板使用宿主移列状态并保留未知列任务',async ({page})=>{
  await page.goto('/foundations-v5-react/?config');
  const board=page.getByRole('region',{name:'配置发布任务看板'});
  const todo=board.getByRole('region',{name:'待处理'});
  const reviewing=board.getByRole('region',{name:'复核中'});
  const unknown=board.getByRole('region',{name:'未分类'});
  await expect(todo.getByText('校验预览环境变量')).toBeVisible();
  await expect(unknown.getByText('迁移说明待归档')).toBeVisible();
  await expect(page.getByRole('status',{name:'未分类任务'})).toHaveText('未分类：迁移说明待归档');

  const move=board.getByRole('combobox',{name:'配置发布任务看板 task-1 移动到'});
  await move.selectOption('doing');
  await expect(reviewing.getByText('校验预览环境变量')).toBeVisible();
  await expect(todo.getByText('校验预览环境变量')).toHaveCount(0);
  await expect(move).toBeFocused();
});

test('发布消息可单条和批量标为已读并保持焦点',async ({page})=>{
  await page.goto('/foundations-v5-react/?config');
  const trigger=page.getByRole('button',{name:/发布消息/});
  await trigger.click();
  const first=page.getByRole('article',{name:'预览环境检查通过'});
  await expect(first.getByText('未读')).toBeVisible();
  await first.getByRole('button',{name:'标为已读'}).click();
  await expect(first).toBeFocused();
  await expect(trigger).toContainText('未读 1');
  await expect(first.getByText('已读')).toBeVisible();
  await page.getByRole('button',{name:'全部标为已读'}).click();
  await expect(page.getByRole('heading',{name:'发布消息'}).last()).toBeFocused();
  await expect(trigger).toContainText('未读 0');
  await expect(page.getByRole('status',{name:'消息阅读状态'})).toHaveText('所有消息已标为已读');
});
