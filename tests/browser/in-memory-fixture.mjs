import {buildSync} from 'esbuild';
import {readFileSync} from 'node:fs';

/** 用当前正式包与主题构造浏览器夹具，构建结果保存在内存中。 */
export function createFixture(imports,styles=['style.css']) {
  return async function fixture(page,body) {
    const script=buildSync({stdin:{contents:`import * as React from 'react';
      import {createRoot} from 'react-dom/client';
      ${imports}
      ${body}
      createRoot(document.getElementById('root')).render(<App/>);`,loader:'tsx',resolveDir:process.cwd()},bundle:true,write:false,format:'esm'}).outputFiles[0].text;
    const css=styles.map(name=>readFileSync('packages/theme/dist/'+name,'utf8')).join('\n');
    await page.route('**/extended-boundary.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/extended-boundary.css"></head><body class="xui"><div id="root"></div><script type="module" src="/extended-boundary.js"></script></body></html>'}));
    await page.route('**/extended-boundary.css',route=>route.fulfill({contentType:'text/css',body:css}));
    await page.route('**/extended-boundary.js',route=>route.fulfill({contentType:'text/javascript',body:script}));
    await page.goto('/extended-boundary.html');
  };
}
