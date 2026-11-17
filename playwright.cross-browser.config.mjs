import {defineConfig} from '@playwright/test';
import base from './playwright.config.mjs';
// 跨引擎验收使用正式消费者示例；真实 Chrome 缩放仍由原专属用例负责。
export default defineConfig({...base,
 outputDir:'test-results/foundation-cross',
 testMatch:[/completion-configuration\.spec\.mjs/,/content-review\.spec\.mjs/,/asset-workbench\.spec\.mjs/,/report-workbench\.spec\.mjs/,/configuration-boundaries\.spec\.mjs/,/creation-boundaries\.spec\.mjs/,/specialties\.spec\.mjs/,/specialty-pages\.spec\.mjs/],
 use:{...base.use,launchOptions:{}},
 reporter:[['list'],['json',{outputFile:'test-results/cross-browser.json'}]],
 projects:[{name:'chromium',use:{browserName:'chromium',launchOptions:base.use.launchOptions}},{name:'firefox',grepInvert:/真正浏览器200%缩放/,use:{browserName:'firefox'}},{name:'webkit',grepInvert:/真正浏览器200%缩放/,use:{browserName:'webkit'}}],
});
