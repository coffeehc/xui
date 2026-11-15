import {test,expect} from '@playwright/test';

test('local size, explicit size and independent immediate/manual queries',async({page})=>{
  await page.goto('/foundations-v5-react/');
  const immediate=page.getByRole('textbox',{name:'Search records'});
  await immediate.fill('research');
  await expect(page.getByLabel('Active filters')).toHaveText('research / all');
  await expect(page.getByLabel('Read count')).toHaveText('0');
  const manual=page.getByRole('textbox',{name:'Identifier',exact:true});
  await manual.fill('id-1');
  await expect(page.getByLabel('Read count')).toHaveText('0');
  await manual.press('Enter');
  await expect(page.getByLabel('Read count')).toHaveText('1');
  await expect(page.getByText('Applied id-1',{exact:true})).toBeVisible();
  const inherit=page.getByRole('button',{name:'Inherit size'}),large=page.getByRole('button',{name:'Explicit large'});
  await expect(inherit).toHaveAttribute('data-size','sm');
  await expect(large).toHaveAttribute('data-size','lg');
  expect((await large.boundingBox()).height).toBeGreaterThan((await inherit.boundingBox()).height);
  await page.getByRole('combobox',{name:'Local control size'}).click();
  await page.getByRole('option',{name:'Large',exact:true}).click();
  await expect(inherit).toHaveAttribute('data-size','lg');
  await expect(immediate).toHaveValue('research');
  await expect(manual).toHaveValue('id-1');
  await expect(page.getByLabel('Read count')).toHaveText('1');
});

test('field parts, draft retention, portal theme and close focus',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/foundations-v5-react/');
  const trigger=page.getByRole('button',{name:'Edit record'});
  await trigger.click();
  const dialog=page.getByRole('dialog',{name:'Edit record'});
  await expect(dialog).toHaveAttribute('data-xui-theme','research');
  await expect(dialog).toHaveAttribute('data-control-size','sm');
  const input=dialog.getByRole('textbox',{name:'Record name'});
  await expect(input).toHaveAccessibleDescription('A name for this record');
  await input.fill('Retained draft');
  await dialog.getByRole('button',{name:'Save',exact:true}).click();
  await expect(input).toHaveAttribute('aria-invalid','true');
  await expect(input).toHaveAccessibleDescription(/A name.*Save failed/);
  await expect(input).toHaveValue('Retained draft');
  await input.fill('Corrected draft');
  await expect(input).toHaveAccessibleDescription('A name for this record');
  await dialog.getByRole('combobox',{name:'Editor category'}).click();
  const popup=page.getByRole('listbox');
  await expect(popup).toBeVisible();
  await expect(page.locator('.xui-select-popup').filter({has:page.getByRole('option',{name:'Ready',exact:true})})).toHaveAttribute('data-xui-theme','research');
  await page.getByRole('option',{name:'Ready',exact:true}).click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(errors).toEqual([]);
});

test('scoped component styles and narrow container wrapping',async({page})=>{
  await page.goto('/foundations-v5-react/');
  const button=page.getByRole('button',{name:'Inherit size'});
  expect(await button.evaluate(node=>getComputedStyle(node).borderRadius)).toBe(
    await button.evaluate(node=>{const probe=document.createElement('span');probe.style.borderRadius='var(--radius-lg)';node.parentElement.append(probe);const radius=getComputedStyle(probe).borderRadius;probe.remove();return radius;}));
  const baseline=page.getByRole('button',{name:'Baseline appearance'});
  expect(await baseline.evaluate(node=>getComputedStyle(node).borderRadius)).not.toBe(await button.evaluate(node=>getComputedStyle(node).borderRadius));
  for(const width of [1280,375]){
    await page.setViewportSize({width,height:900});
    await expect(page.getByRole('textbox',{name:'Search records'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
  await page.getByRole('button',{name:'Edit record'}).click();
  await page.evaluate(()=>document.documentElement.style.fontSize='200%');
  const input=page.getByRole('textbox',{name:'Record name'});
  await input.fill('Long draft');
  await input.press('Tab');
  await expect(input).toHaveValue('Long draft');
});

test('standalone item wraps its action while keeping the same keyboard target',async({page})=>{
  await page.goto('/foundations-v5-react/');
  const edit=page.getByRole('button',{name:'Edit record'});
  const item=page.locator('[data-xui-component="item"][data-xui-part="root"]').filter({has:edit});
  const title=item.getByText('Research project',{exact:true});
  await edit.focus();
  const original=await edit.elementHandle();
  const wide=await title.boundingBox();
  expect((await edit.boundingBox()).x).toBeGreaterThan(wide.x+wide.width);
  await page.setViewportSize({width:360,height:800});
  await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
  await expect.poll(async()=>(await edit.boundingBox()).y-(await title.boundingBox()).y).toBeGreaterThan(0);
  expect(await edit.evaluate((node,previous)=>previous===node,original)).toBe(true);
  await expect(edit).toBeFocused();
  await edit.press('Enter');
  await expect(page.getByRole('dialog',{name:'Edit record'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(edit).toBeFocused();
});

test('size, validation and selection recipes follow the displayed parts', async ({page}) => {
  await page.goto('/foundations-v5-react/');
  const description = page.getByText('Shared research workspace', {exact:true});
  const original = await description.evaluate(node => getComputedStyle(node).fontWeight);
  const select = page.getByRole('checkbox', {name:'Select project'});
  await select.check();
  await expect(description).toHaveCSS('font-weight', await description.evaluate(node =>
    getComputedStyle(node).getPropertyValue('--font-weight-heading').trim()));
  await select.uncheck();
  await expect(description).toHaveCSS('font-weight', original);

  const group = page.locator('[data-xui-component="inputGroup"][data-xui-part="root"]').first();
  await expect(group.locator('[data-xui-part="addon"]')).toHaveAttribute('data-control-size', 'sm');
  await page.getByRole('button', {name:'Edit record'}).click();
  const label = page.getByText('Record name', {exact:true});
  const before = await label.evaluate(node => getComputedStyle(node).color);
  await page.getByRole('button', {name:'Save', exact:true}).click();
  await expect(label).toHaveAttribute('data-invalid', 'true');
  await expect(label).not.toHaveCSS('color', before);
  await page.getByRole('textbox', {name:'Record name'}).fill('Correction');
  await expect(label).toHaveCSS('color', before);
});

test('conversation tools show real counts and unknown results, and folding preserves the draft', async ({page}) => {
  await page.setViewportSize({width:390,height:720});
  await page.goto('/workspace-react/?tools');
  const single = page.getByRole('region', {name:'Read the latest notes'});
  await expect(single.getByText('Read notes')).toBeVisible();
  await expect(single.getByRole('button')).toHaveCount(0);
  const multi = page.getByRole('region', {name:'Prepare the weekly report'});
  const toggle = multi.getByRole('button', {name:'3 tool calls · 1 completed, 1 running, 1 result unknown'});
  const draft = page.getByRole('textbox', {name:'Message draft'});
  await draft.fill('Keep this message');
  await toggle.focus();
  await toggle.press('Enter');
  await expect(multi.getByText('Result unknown', {exact:true})).toBeVisible();
  await toggle.press('Space');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(draft).toHaveValue('Keep this message');
});
