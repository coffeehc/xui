import {test,expect} from '@playwright/test';

const configPage=/\/foundations-v5-react\/pages\/config\.js\?attempt=\d+$/;
const pageModules=/\/foundations-v5-react\/pages\/[^/]+\.js$/;
const pageStyles=/\/foundations-v5-react\/styles\/[^/]+\.css$/;
const stylePaths=['/foundations-v5-react/styles/floating.css','/foundations-v5-react/styles/configuration-tools.css'];

function pathname(url){return new URL(url).pathname;}
async function optionalStyleLinks(page){
  return page.locator('link[rel="stylesheet"]').evaluateAll((links,paths)=>links.filter(link=>paths.some(path=>link.href.endsWith(path))).map(link=>new URL(link.href).pathname).sort(),stylePaths);
}

test('?config 只加载当前页入口和必需样式，且草稿可提交',async({page})=>{
  const requests=[];
  page.on('request',request=>{if(pageModules.test(pathname(request.url()))||pageStyles.test(pathname(request.url())))requests.push(request.url());});
  await page.goto('/foundations-v5-react/?config');
  await expect(page.getByRole('heading',{name:'配置发布工作台'})).toBeVisible();

  const moduleRequests=requests.filter(url=>pageModules.test(pathname(url)));
  const cssRequests=requests.filter(url=>pageStyles.test(pathname(url))).map(pathname);
  expect(moduleRequests).toHaveLength(1);
  expect(pathname(moduleRequests[0])).toBe('/foundations-v5-react/pages/config.js');
  expect(new URL(moduleRequests[0]).searchParams.get('attempt')).toMatch(/^\d+$/);
  expect(cssRequests.sort()).toEqual([...stylePaths].sort());

  const form=page.getByRole('form',{name:'配置发布草稿'});
  await page.getByRole('textbox',{name:'发布名称'}).fill('module-load-smoke');
  await form.getByRole('button',{name:'提交发布草稿'}).click();
  await expect(page.getByRole('status',{name:'发布草稿状态'})).toContainText('发布草稿已提交：module-load-smoke');
});

test('页面入口加载失败后不自动重试，显式重试更换attempt并重新持有样式',async({page})=>{
  const attempts=[];
  await page.route(configPage,async route=>{
    attempts.push(new URL(route.request().url()).searchParams.get('attempt'));
    if(attempts.length===1)await route.abort();
    else await route.continue();
  });
  await page.goto('/foundations-v5-react/?config');
  await expect(page.getByRole('alert').getByText('示例加载失败')).toBeVisible();
  await expect.poll(()=>attempts.length).toBe(1);
  await page.waitForTimeout(350);
  expect(attempts).toHaveLength(1);
  await expect.poll(async()=>page.locator('link[rel="stylesheet"]').evaluateAll(links=>links.filter(link=>link.href.includes('/foundations-v5-react/styles/')).length)).toBe(0);

  await page.getByRole('button',{name:'重试加载'}).click();
  await expect(page.getByRole('heading',{name:'配置发布工作台'})).toBeVisible();
  expect(attempts).toHaveLength(2);
  expect(attempts[1]).not.toBe(attempts[0]);
  await expect.poll(async()=>page.locator('link[rel="stylesheet"]').evaluateAll((links,paths)=>links.filter(link=>paths.some(path=>link.href.endsWith(path))).map(link=>new URL(link.href).pathname).sort(),stylePaths)).toEqual([...stylePaths].sort());
});

test('配置样式加载失败时不提前显示页面，显式重试后恢复且不保留重复链接',async({page})=>{
  const attempts=[];
  const cssAttempts=[];
  const moduleResponses=[];
  page.on('response',response=>{if(configPage.test(response.url()))moduleResponses.push(response);});
  await page.route(configPage,async route=>{
    attempts.push(new URL(route.request().url()).searchParams.get('attempt'));
    await route.continue();
  });
  await page.route(/\/foundations-v5-react\/styles\/configuration-tools\.css$/,async route=>{
    cssAttempts.push(route.request().url());
    if(cssAttempts.length===1)await route.abort();
    else await route.continue();
  });
  await page.goto('/foundations-v5-react/?config');
  await expect(page.getByRole('alert').getByText('示例加载失败')).toBeVisible();
  await expect.poll(()=>moduleResponses.some(response=>response.status()===200)).toBe(true);
  await expect(page.getByRole('heading',{name:'配置发布工作台'})).toHaveCount(0);
  await expect.poll(async()=>page.locator('link[rel="stylesheet"]').evaluateAll(links=>links.filter(link=>link.href.includes('/foundations-v5-react/styles/')).length)).toBe(0);

  await page.getByRole('button',{name:'重试加载'}).click();
  await expect(page.getByRole('heading',{name:'配置发布工作台'})).toBeVisible();
  expect(attempts).toHaveLength(2);
  expect(attempts[1]).not.toBe(attempts[0]);
  expect(cssAttempts).toHaveLength(2);
  await expect.poll(async()=>page.locator('link[rel="stylesheet"]').evaluateAll((links,paths)=>links.filter(link=>paths.some(path=>link.href.endsWith(path))).map(link=>new URL(link.href).pathname).sort(),stylePaths)).toEqual([...stylePaths].sort());
});

test('确定性生命周期事件保留持久页面状态，非持久离场释放样式',async({page})=>{
  await page.goto('/foundations-v5-react/?config');
  await expect(page.getByRole('heading',{name:'配置发布工作台'})).toBeVisible();
  const name=page.getByRole('textbox',{name:'发布名称'});
  await name.fill('bfcache-retained');
  await expect.poll(async()=>optionalStyleLinks(page)).toEqual([...stylePaths].sort());

  // 直接派发生命周期事件，验证persisted分支，不模拟真实BFCache导航。
  await page.evaluate(()=>{
    window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
    window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
  });
  await expect(name).toHaveValue('bfcache-retained');
  await expect.poll(async()=>optionalStyleLinks(page)).toEqual([...stylePaths].sort());
  await page.getByRole('form',{name:'配置发布草稿'}).getByRole('button',{name:'提交发布草稿'}).click();
  await expect(page.getByRole('status',{name:'发布草稿状态'})).toContainText('发布草稿已提交：bfcache-retained');

  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false})));
  await expect.poll(async()=>optionalStyleLinks(page)).toEqual([]);
});
