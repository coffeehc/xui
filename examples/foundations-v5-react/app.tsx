import * as React from 'react';
import {createRoot} from 'react-dom/client';
import {ErrorState,LoadingState,RenderBoundary,useResource} from '@coffeehc/xui-react/feedback';
import {createModuleResource} from '@coffeehc/xui-runtime/loading';
import {bootstrapBrowserExample} from '../shared/bootstrap-browser';
import pages from './pages.json';
import '@coffeehc/xui-theme/critical.css';

bootstrapBrowserExample();
const params=new URLSearchParams(location.search);
const key=Object.keys(pages).find(key=>params.has(key))??'foundation';
const page=pages[key as keyof typeof pages];

// 构建器按同一清单生成页面入口；只加载当前页面及其可选样式，失败由用户显式重试。
const resource=createModuleResource<React.ComponentType>({
  timeoutMs:10000,
  resolve:(_key,{request})=>({
    moduleURL:new URL(`./pages/${key}.js?attempt=${request}`,import.meta.url).href,
    styles:page.styles.map(part=>new URL(`./styles/${part}.css`,import.meta.url).href),
  }),
  load:async url=>{
    const component=(await import(url))[page.exportName];
    if(typeof component!=='function')throw new TypeError('The selected page export is not a component');
    return component;
  },
});
// 浏览器缓存整页时仍由原文档持有样式，真正离开时才释放。
window.addEventListener('pagehide',event=>{if(!event.persisted)resource.destroy();});
void resource.load(key);

function App(){
  const state=useResource(resource),Page=state.value?.module;
  return <>{state.busy&&<LoadingState>正在加载示例…</LoadingState>}
    {state.status==='error'&&<ErrorState title="示例加载失败" retryLabel="重试加载" onRetry={()=>resource.retry()}/>}
    {Page&&<RenderBoundary fallback={(_error,reset)=><ErrorState title="示例显示失败" retryLabel="重新显示" onRetry={reset}/>}><Page/></RenderBoundary>}
  </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
