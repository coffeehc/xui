import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';

const fixture=createFixture(`
  import {TagInput,DurationInput,TreeMultiSelect} from '@coffeehc/xui-react/creation-fields';
  import {ImageCropper,SignaturePad,VideoPlayer} from '@coffeehc/xui-react/creative-media';
  import {Tour} from '@coffeehc/xui-react/arrange';
  import {Countdown} from '@coffeehc/xui-react/time-display';
`);

test('倒计时在 StrictMode 下仅完成一次并清理计时器，新截止时刻可再启动',async({page})=>{
  await page.clock.install({time:new Date('2026-11-16T00:00:00Z')});
  await fixture(page,`const active=new Set();const interval=window.setInterval.bind(window),clear=window.clearInterval.bind(window);
    window.setInterval=(...args)=>{const id=interval(...args);active.add(id);return id;};
    window.clearInterval=id=>{active.delete(id);clear(id);};window.intervalCount=()=>active.size;window.completed=0;
    function App(){const [until,setUntil]=React.useState(Date.UTC(2026,10,16)+2000);return <React.StrictMode><Countdown until={until} onComplete={()=>window.completed++}/><button onClick={()=>setUntil(Date.now()+2000)}>重新计时</button></React.StrictMode>}`);
  await page.clock.runFor(2500);
  await expect(page.getByRole('timer')).toHaveText('00:00:00');
  expect(await page.evaluate(()=>({done:window.completed,intervals:window.intervalCount()}))).toEqual({done:1,intervals:0});
  await page.getByRole('button',{name:'重新计时'}).click();
  await page.clock.runFor(2500);
  expect(await page.evaluate(()=>({done:window.completed,intervals:window.intervalCount()}))).toEqual({done:2,intervals:0});
});

test('时长保留编辑中的其他字段，部分填写阻止提交，reset 保持当前总秒数',async({page})=>{
  await fixture(page,`function App(){const [value,setValue]=React.useState(90061);return <form><DurationInput label="时长" value={value} onValueChange={setValue} name="seconds"/></form>}`);
  const hours=page.getByRole('spinbutton',{name:'时长 小时'}),minutes=page.getByRole('spinbutton',{name:'时长 分钟'}),seconds=page.getByRole('spinbutton',{name:'时长 秒'});
  await minutes.fill('');await expect(hours).toHaveValue('25');await expect(seconds).toHaveValue('1');
  expect(await page.locator('form').evaluate(node=>node.checkValidity())).toBe(false);
  await minutes.fill('2');
  expect(await page.locator('form').evaluate(node=>new FormData(node).get('seconds'))).toBe('90121');
  await page.locator('form').evaluate(node=>node.reset());await expect(minutes).toHaveValue('2');
  await hours.fill('3000000000000');
  expect(await page.locator('form').evaluate(node=>node.checkValidity())).toBe(false);
  expect(await page.locator('form').evaluate(node=>new FormData(node).get('seconds'))).toBe('');
  await hours.fill('');await minutes.fill('');await seconds.fill('');
  expect(await page.locator('form').evaluate(node=>node.checkValidity())).toBe(true);
  expect(await page.locator('form').evaluate(node=>new FormData(node).get('seconds'))).toBe('');
});

test('树形多选的父级半选和批量选择保留禁用与历史身份，完成后回焦',async({page})=>{
  await fixture(page,`const options=[{id:'p',label:'栏目',children:[{id:'a',label:'甲'},{id:'b',label:'乙'},{id:'locked',label:'固定',disabled:true}]}];
    function App(){const [value,setValue]=React.useState(['locked','legacy']);return <form><TreeMultiSelect label="投放" options={options} value={value} onValueChange={setValue} name="channel"/></form>}`);
  const trigger=page.getByRole('button',{name:'投放（2）'});await trigger.click();
  const dialog=page.getByRole('dialog',{name:'投放'});
  await expect(dialog.getByRole('checkbox',{name:'固定',exact:true})).toBeDisabled();
  await dialog.getByRole('checkbox',{name:'甲',exact:true}).check();
  expect(await dialog.getByRole('checkbox',{name:'栏目',exact:true}).evaluate(node=>node.indeterminate)).toBe(true);
  await dialog.getByRole('checkbox',{name:'栏目',exact:true}).check();
  await expect(dialog.getByRole('checkbox',{name:'乙',exact:true})).toBeChecked();
  await dialog.getByRole('checkbox',{name:'栏目',exact:true}).uncheck();
  expect(await page.locator('form').evaluate(node=>new FormData(node).getAll('channel'))).toEqual(['locked','legacy']);
  await dialog.getByRole('button',{name:'完成选择'}).click();await expect(trigger).toBeFocused();
});

test('自由标签尊重组合输入、去重与回退删除，名字进入重复表单字段',async({page})=>{
  await fixture(page,`function App(){const [value,setValue]=React.useState(['独家']);return <form><TagInput label="标签" value={value} onValueChange={setValue} name="tag"/></form>}`);
  const input=page.getByRole('textbox',{name:'标签'});await input.fill('渠道');
  expect(await input.evaluate(node=>!node.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,cancelable:true,bubbles:true})))).toBe(false);
  expect(await page.locator('form').evaluate(node=>new FormData(node).getAll('tag'))).toEqual(['独家']);
  await input.press('Enter');await input.fill('独家');await input.press('Enter');
  expect(await page.locator('form').evaluate(node=>new FormData(node).getAll('tag'))).toEqual(['独家','渠道']);
  await input.press('Backspace');expect(await page.locator('form').evaluate(node=>new FormData(node).getAll('tag'))).toEqual(['独家']);
});

test('裁剪导出 PNG 对应原图区域，来源切换丢弃旧导出回调并恢复',async({page})=>{
  await fixture(page,`const source='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><path fill="red" d="M0 0h100v100H0z"/><path fill="lime" d="M100 0h100v100H100z"/></svg>');
    window.exports=0;function App(){const [src,setSrc]=React.useState(source);const [crop,setCrop]=React.useState({x:.5,y:0,width:.5,height:1});return <><ImageCropper label="封面" src={src} alt="样本" value={crop} onValueChange={setCrop} onExport={async blob=>{
      window.exports++;const bitmap=await createImageBitmap(blob);const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
      const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);window.pixels={width:bitmap.width,height:bitmap.height,pixel:[...ctx.getImageData(50,50,1,1).data],type:blob.type};bitmap.close();
    }}/><button onClick={()=>setSrc(source+' ')}>替换来源</button></>}`);
  const exportButton=page.getByRole('button',{name:'导出裁剪图片'});await expect(exportButton).toBeEnabled();await exportButton.click();
  await expect.poll(()=>page.evaluate(()=>window.pixels)).toEqual({width:100,height:100,pixel:[0,255,0,255],type:'image/png'});
  await page.evaluate(()=>{window.originalBlob=HTMLCanvasElement.prototype.toBlob;window.pending=[];HTMLCanvasElement.prototype.toBlob=function(callback){window.pending.push(callback);};});
  await exportButton.click();await page.getByRole('button',{name:'替换来源'}).click();
  await page.evaluate(()=>window.pending[0](new Blob(['old'],{type:'image/png'})));
  expect(await page.evaluate(()=>window.exports)).toBe(1);
  await page.evaluate(()=>{HTMLCanvasElement.prototype.toBlob=window.originalBlob;});
  await expect(exportButton).toBeEnabled();await exportButton.click();await expect.poll(()=>page.evaluate(()=>window.exports)).toBe(2);
});

test('引导重排后跟随目标位置，缺失目标有反馈且关闭后回到入口',async({page})=>{
  await fixture(page,`function App(){const [open,setOpen]=React.useState(false),[index,setIndex]=React.useState(0);const target=React.useRef(null),trigger=React.useRef(null);
    const steps=React.useMemo(()=>[{id:'a',title:'封面',description:'核对封面',target:()=>target.current},{id:'b',title:'发布',description:'核对发布时间',target:()=>null}],[]);
    return <><button ref={trigger} onClick={()=>setOpen(true)}>开始</button><div ref={target} style={{height:100,marginTop:700}}>目标</div><Tour open={open} onOpenChange={setOpen} index={index} onIndexChange={setIndex} steps={steps} finalFocus={trigger}/></>}`);
  const trigger=page.getByRole('button',{name:'开始',exact:true});await trigger.click();
  await expect(page.getByRole('dialog',{name:'封面'})).toBeVisible();
  const target=page.getByText('目标',{exact:true}),highlight=page.locator('.xui-tour-highlight');
  const a=await target.boundingBox(),b=await highlight.boundingBox();expect(Math.abs(a.y-b.y)).toBeLessThan(1);expect(Math.abs(a.width-b.width)).toBeLessThan(1);
  await page.getByRole('button',{name:'下一步',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('当前目标暂不可见');
  await page.getByRole('button',{name:'完成引导',exact:true}).click();await expect(trigger).toBeFocused();
});

test('视频从失败来源切换到内存 WebM 后能实际解码与播放',async({page})=>{
  await fixture(page,`function App(){const [src,setSrc]=React.useState('data:video/webm,invalid');window.setVideoSource=setSrc;return <VideoPlayer label="视频" src={src} muted/>}`);
  await expect(page.getByRole('alert')).toContainText('视频加载失败');
  await page.evaluate(async()=>{
    const canvas=document.createElement('canvas');canvas.width=64;canvas.height=32;
    const context=canvas.getContext('2d'),stream=canvas.captureStream(30),recorder=new MediaRecorder(stream,{mimeType:'video/webm'}),chunks=[];
    recorder.addEventListener('dataavailable',event=>{if(event.data.size)chunks.push(event.data);});
    const complete=new Promise(resolve=>recorder.addEventListener('stop',resolve,{once:true}));
    recorder.start();let frame=0;
    const paint=setInterval(()=>{context.fillStyle=frame++%2?'red':'blue';context.fillRect(0,0,64,32);},30);
    await new Promise(resolve=>setTimeout(resolve,300));clearInterval(paint);recorder.stop();await complete;stream.getTracks().forEach(track=>track.stop());
    window.videoUrl=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}));window.setVideoSource(window.videoUrl);
  });
  const video=page.getByLabel('视频');
  await expect.poll(()=>video.evaluate(node=>node.readyState)).toBeGreaterThanOrEqual(2);
  expect(await video.evaluate(node=>({width:node.videoWidth,height:node.videoHeight}))).toEqual({width:64,height:32});
  await expect(page.getByRole('alert')).toHaveCount(0);
  await video.evaluate(node=>node.play());
  await expect.poll(()=>video.evaluate(node=>node.currentTime)).toBeGreaterThan(0);
  await page.evaluate(()=>URL.revokeObjectURL(window.videoUrl));
});
