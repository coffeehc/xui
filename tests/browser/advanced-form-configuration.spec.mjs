import {test,expect} from '@playwright/test';
import {createFixture} from './in-memory-fixture.mjs';
const fixture=createFixture(`import {Cascader,Transfer,ColorPicker,Rating,OTPInput,EditableText,MentionsInput} from '@coffeehc/xui-react/advanced-fields';
 import {TagInput,DurationInput,TreeMultiSelect} from '@coffeehc/xui-react/creation-fields';
 import {DateTimePicker} from '@coffeehc/xui-react/date-time';
 import {ControlSizeProvider,ThemeScope,compileComponentTheme} from '@coffeehc/xui-react/layout';`);
const options=`[{id:'p',label:'地区',children:[{id:'a',label:'甲'},{id:'locked',label:'固定',disabled:true}]}]`;

test('十一类高级字段只读仍提交宿主值，禁用后全部排除，reset 不回退',async({page})=>{
 await fixture(page,`function App(){const [disabled,setDisabled]=React.useState(false);const common={readOnly:true,disabled,onValueChange:()=>window.writes++};window.writes??=0;return <><button onClick={()=>setDisabled(!disabled)}>切换禁用</button><form id="record">
 <Cascader {...common} label="地区" name="region" options={${options}} value={['p','a']} required/>
 <Transfer {...common} label="审核人" name="owners" options={[{id:'a',label:'甲'}]} value={['a','legacy']} required/>
 <ColorPicker {...common} label="颜色" name="color" value="#112233" swatches={['#445566']}/>
 <Rating {...common} label="评分" name="rating" value={3} required/><OTPInput {...common} label="验证码" name="code" value="123456" required/>
 <EditableText {...common} label="标题" value="记录"/><MentionsInput {...common} label="备注" name="note" value="已复核" options={[]} required/>
 <TagInput {...common} label="标签" name="tag" value={['已确认']} required/><DurationInput {...common} label="时长" name="duration" value={95} required/>
 <TreeMultiSelect {...common} label="渠道" name="channels" options={${options}} value={['a','legacy']} required/>
 <DateTimePicker {...common} label="时间" name="time" value="2026-11-20T10:30" required/>
 </form></>}`);
 const form=page.locator('form'),data=()=>form.evaluate(node=>Object.fromEntries(new FormData(node)));
 const expected={region:'a',owners:'legacy',color:'#112233',rating:'3',code:'123456',note:'已复核',tag:'已确认',duration:'95',channels:'legacy',time:'2026-11-20T10:30'};
 expect(await data()).toEqual(expected);expect(await form.evaluate(node=>node.checkValidity())).toBe(true);
 await page.getByRole('radio',{name:'4 / 5',exact:true}).press('ArrowRight');await page.getByRole('radio',{name:'4 / 5',exact:true}).click({force:true});
 expect(await page.evaluate(()=>window.writes)).toBe(0);expect(await data()).toEqual(expected);
 await form.evaluate(node=>node.reset());expect(await data()).toEqual(expected);await expect(page.getByRole('textbox',{name:'验证码',exact:true})).toHaveValue('123456');
 await page.getByRole('button',{name:'切换禁用'}).click();expect(await data()).toEqual({});expect(await form.evaluate(node=>node.checkValidity())).toBe(true);
});

test('只读空聚合字段和不完整验证码阻止提交，首个无效字段保留回焦',async({page})=>{
 await fixture(page,`function App(){return <form onSubmit={event=>{event.preventDefault();window.submitted=true;}}><input aria-label="首个必填" required/>
 <Cascader label="地区" options={[]} value={[]} onValueChange={()=>{}} readOnly required requiredMessage="请选择城市"/>
 <Transfer label="审核人" options={[{id:'a',label:'甲'},{id:'x',label:'停用',disabled:true}]} value={['x','legacy']} onValueChange={()=>{}} readOnly required/>
 <Rating label="评分" value={0} onValueChange={()=>{}} readOnly required/><OTPInput label="验证码" value="123" onValueChange={()=>{}} required/>
 <MentionsInput label="备注" value="" options={[]} onValueChange={()=>{}} readOnly required/><TagInput label="标签" value={[]} onValueChange={()=>{}} readOnly required/>
 <DurationInput label="时长" value={null} onValueChange={()=>{}} readOnly required/><TreeMultiSelect label="渠道" options={${options}} value={['legacy','p','locked']} onValueChange={()=>{}} readOnly required/>
 <DateTimePicker label="时间" value={null} onValueChange={()=>{}} readOnly required/><button type="submit">提交</button></form>}`);
 await page.getByRole('button',{name:'提交',exact:true}).click();await expect(page.getByRole('textbox',{name:'首个必填',exact:true})).toBeFocused();
 expect(await page.evaluate(()=>window.submitted)).toBeUndefined();await expect(page.getByText('请选择城市', {exact:true})).toBeVisible();
 await page.getByRole('textbox',{name:'首个必填',exact:true}).fill('完成');await page.getByRole('button',{name:'提交',exact:true}).click();await expect(page.getByRole('group',{name:'地区',exact:true})).toBeFocused();
});

test('标签被宿主拒绝时保留草稿，确认后清空，重复提交不新增身份',async({page})=>{
 await fixture(page,`function App(){const [accept,setAccept]=React.useState(false),[value,setValue]=React.useState(['原有']);return <><button onClick={()=>setAccept(true)}>允许变更</button><form><TagInput label="标签" name="tags" value={value} onValueChange={next=>{window.requested=next;if(accept)setValue(next);}}/></form></>}`);
 const input=page.getByRole('textbox',{name:'标签',exact:true});await input.fill(' 新增 ');await input.press('Enter');await expect(input).toHaveValue(' 新增 ');
 expect(await page.locator('form').evaluate(node=>new FormData(node).getAll('tags'))).toEqual(['原有']);
 await page.getByRole('button',{name:'允许变更'}).click();await input.press('Enter');await expect(input).toHaveValue('');
 await input.fill('新增');await input.press('Enter');expect(await page.locator('form').evaluate(node=>new FormData(node).getAll('tags'))).toEqual(['原有','新增']);
});

test('时长未获宿主确认不能提交旧值，外部确认与关联 form 保持一致',async({page})=>{
 await fixture(page,`function App(){const [value,setValue]=React.useState(95);return <><form id="outside"/><DurationInput label="保留时长" name="seconds" form="outside" value={value} onValueChange={next=>window.requested=next} units={['Hours','Minutes','Seconds']}/><button onClick={()=>setValue(window.requested)}>确认时长</button></>}`);
 const minutes=page.getByRole('spinbutton',{name:'保留时长 Minutes',exact:true});await minutes.fill('2');
 const form=page.locator('form');expect(await form.evaluate(node=>new FormData(node).get('seconds'))).toBe('95');expect(await form.evaluate(node=>node.checkValidity())).toBe(false);
 await expect(page.getByText('时长尚未确认',{exact:true})).toBeVisible();await page.getByRole('button',{name:'确认时长'}).click();
 expect(await form.evaluate(node=>node.checkValidity())).toBe(true);expect(await form.evaluate(node=>new FormData(node).get('seconds'))).toBe('155');
 await form.evaluate(node=>node.reset());await expect(minutes).toHaveValue('2');
});

test('穿梭框过滤及批量选择保留保护身份，内容配置只影响呈现',async({page})=>{
 await fixture(page,`function App(){const [value,setValue]=React.useState(['locked','legacy']);return <form><Transfer label="成员" options={[{id:'a',label:'甲'},{id:'b',label:'乙'},{id:'locked',label:'固定',disabled:true}]} value={value} onValueChange={setValue} name="member" sourceLabel="候选" targetLabel="参与者" addLabel="加入" removeLabel="移除" searchLabel={side=>'查找'+side} renderLabel={option=><span>{option.label}同事</span>}/></form>}`);
 await page.getByRole('checkbox',{name:'甲同事'}).check();await page.getByRole('searchbox',{name:'查找候选'}).fill('乙');await page.getByRole('button',{name:'加入',exact:true}).click();
 expect(await page.locator('form').evaluate(node=>new FormData(node).getAll('member'))).toEqual(['locked','legacy','a']);await expect(page.getByRole('checkbox',{name:'固定同事'})).toBeDisabled();
});

test('十一类字段的主题与局部尺寸继承，主题切换保留节点及值',async({page})=>{
 await fixture(page,`const css=compileComponentTheme('advanced',[
 {component:'cascader',part:'select',size:'sm',style:{color:'rgb(16, 48, 80)'}},{component:'transfer',part:'heading',style:{color:'rgb(16, 48, 80)'}},
 {component:'colorPicker',part:'value',style:{color:'rgb(16, 48, 80)'}},{component:'rating',part:'icon',style:{color:'rgb(16, 48, 80)'}},
 {component:'otpInput',part:'slot',state:'current',style:{borderColor:'rgb(16, 48, 80)'}},{component:'editableText',part:'trigger',style:{color:'rgb(16, 48, 80)'}},
 {component:'mentionsInput',part:'input',style:{color:'rgb(16, 48, 80)'}},{component:'tagInput',part:'add',style:{color:'rgb(16, 48, 80)'}},
 {component:'durationInput',part:'label',style:{color:'rgb(16, 48, 80)'}},{component:'treeMultiSelect',part:'value',style:{color:'rgb(16, 48, 80)'}},
 {component:'dateTimePicker',part:'input',style:{color:'rgb(16, 48, 80)'}}]);
 function App(){const [themed,setThemed]=React.useState(true),[size,setSize]=React.useState('sm');return <><style>{css}</style><button onClick={()=>{setThemed(!themed);setSize('lg');}}>切换呈现</button><ThemeScope name={themed?'advanced':'baseline'}><ControlSizeProvider size={size}>
 <Cascader label="地区" options={${options}} value={['p','a']} onValueChange={()=>{}}/><Transfer label="成员" options={[]} value={[]} onValueChange={()=>{}}/>
 <ColorPicker label="颜色" value="#112233" onValueChange={()=>{}}/><Rating label="评分" value={2} onValueChange={()=>{}}/><OTPInput label="验证码" value="123456" onValueChange={()=>{}}/>
 <EditableText label="标题" value="记录" onValueChange={()=>{}}/><MentionsInput label="备注" value="正文" options={[]} onValueChange={()=>{}}/>
 <TagInput label="标签" value={[]} onValueChange={()=>{}}/><DurationInput label="时长" value={95} onValueChange={()=>{}}/><TreeMultiSelect label="渠道" options={[]} value={['legacy']} onValueChange={()=>{}}/>
 <DateTimePicker label="时间" value="2026-11-20T10:30" onValueChange={()=>{}}/>
 </ControlSizeProvider></ThemeScope></>}`);
 for(const [name,part] of [['cascader','select'],['transfer','heading'],['color-picker','value'],['rating','icon'],['editable-text','trigger'],['mentions-input','input'],['tag-input','add'],['duration-input','label'],['tree-multi-select','value'],['date-time-picker','input']]){
  const node=page.locator(`[data-xui-${name}-part="${part}"]`).first();await expect(node).toHaveCSS('color','rgb(16, 48, 80)');await expect(node).toHaveAttribute('data-control-size','sm');
 }
 await expect(page.locator('[data-xui-otp-input-part="slot"][data-current="true"]')).toHaveCSS('border-color','rgb(16, 48, 80)');
 const input=page.getByRole('textbox',{name:'备注',exact:true});await input.evaluate(node=>window.retained=node);await page.getByRole('button',{name:'切换呈现'}).click();
 expect(await input.evaluate(node=>node===window.retained)).toBe(true);await expect(input).toHaveValue('正文');await expect(input).toHaveAttribute('data-control-size','lg');
});

test('内联编辑只在显式保存时请求，锁定编辑与输入法不产生误保存',async({page})=>{
 await fixture(page,`function App(){const [readOnly,setReadOnly]=React.useState(false);return <><button onClick={()=>setReadOnly(!readOnly)}>切换只读</button><EditableText label="标题" value="原文" onValueChange={value=>window.saved=value} readOnly={readOnly} editLabel="修改标题" saveLabel="确认" cancelLabel="放弃"/></>}`);
 await page.getByRole('button',{name:'修改标题'}).click();const input=page.getByRole('textbox',{name:'标题'});await input.fill('新文');
 await input.evaluate(node=>node.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true,bubbles:true,cancelable:true})));expect(await page.evaluate(()=>window.saved)).toBeUndefined();
 await input.press('Escape');await expect(page.getByRole('button',{name:'修改标题'})).toBeFocused();expect(await page.evaluate(()=>window.saved)).toBeUndefined();
 await page.getByRole('button',{name:'修改标题'}).click();await input.fill('新文');await page.getByRole('button',{name:'确认',exact:true}).click();expect(await page.evaluate(()=>window.saved)).toBe('新文');
 await page.getByRole('button',{name:'修改标题'}).click();await page.getByRole('button',{name:'切换只读'}).click();await expect(input).toHaveCount(0);await expect(page.getByRole('button',{name:'修改标题'})).toBeDisabled();
});

test('记录页用同一份宿主状态贯穿主题尺寸、只读和实际表单提交',async({page})=>{
 await page.goto('/foundations-v5-react/');await expect(page.getByRole('heading',{name:'记录配置',exact:true})).toBeVisible();
 const tags=page.getByRole('textbox',{name:'记录标签',exact:true});await tags.fill('复核中');await tags.press('Enter');
 await page.getByRole('button',{name:'保存记录配置',exact:true}).click();await expect(page.getByLabel('记录保存结果')).toContainText('标签 待审核、复核中，时长 95 秒');
 await page.getByRole('checkbox',{name:'只读记录',exact:true}).check();await page.getByRole('checkbox',{name:'记录主题',exact:true}).uncheck();
 await page.getByRole('combobox',{name:'Local control size',exact:true}).click();await page.getByRole('option',{name:'Large',exact:true}).click();
 await expect(tags).toHaveAttribute('readonly','');await expect(tags).toHaveAttribute('data-control-size','lg');
 await page.getByRole('button',{name:'保存记录配置',exact:true}).click();await expect(page.getByLabel('记录保存结果')).toContainText('负责人 lin、legacy');
});

for(const width of [390,1280])test(`记录配置在 ${width}px 的主题浮层和表单布局可用`,async({page},info)=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.setViewportSize({width,height:900});await page.emulateMedia({colorScheme:width===390?'dark':'light',reducedMotion:'reduce'});
 await page.addInitScript(()=>sessionStorage.setItem('ui.theme.mode','system'));await page.goto('/foundations-v5-react/');
 const record=page.locator('#record-settings');await expect(record.getByRole('heading',{name:'记录配置',exact:true})).toBeVisible();await expect(page.locator('html')).toHaveAttribute('data-theme-effective',width===390?'dark':'light');
 if(width===390)await page.evaluate(()=>{document.documentElement.dir='rtl';document.documentElement.style.fontSize='200%';});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await expect(record.locator('[data-xui-top-nav-part="list"]')).toHaveCSS('list-style-type','none');
 const select=record.getByRole('combobox',{name:'归属地区 1',exact:true});expect((await select.boundingBox()).height).toBeLessThan(2*await select.evaluate(node=>parseFloat(getComputedStyle(node).minBlockSize)));
 const trigger=record.getByRole('button',{name:'可见地区（1）',exact:true});await trigger.click();const dialog=page.getByRole('dialog',{name:'可见地区',exact:true});await expect(dialog).toBeVisible();
 await expect(dialog).toHaveAttribute('data-xui-theme','record-settings');await expect(dialog).toHaveAttribute('data-control-size','sm');
 await dialog.getByRole('checkbox',{name:'杭州',exact:true}).check();await dialog.getByRole('button',{name:'完成选择',exact:true}).click();
 await expect(record.getByRole('button',{name:'可见地区（2）',exact:true})).toBeFocused();
 await record.getByRole('button',{name:'保存范围',exact:true}).click();const tip=page.getByRole('dialog',{name:'保存范围',exact:true});await expect(tip).toContainText('宿主确认的值');await page.keyboard.press('Escape');
 await record.getByRole('button',{name:'保存记录配置',exact:true}).click();await expect(page.getByLabel('记录保存结果')).toContainText('已保存 春季发布记录');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);expect(errors).toEqual([]);
 await page.evaluate(()=>window.scrollTo(0,0));await record.screenshot({path:info.outputPath(`record-settings-${width}.png`)});
});

// 标签草稿不是聚合必填值，已有标签可直接提交；移除最后一项才变为无效。
test('必填标签校验已确认集合，不把空新增草稿当成缺失',async({page})=>{
 await fixture(page,`function App(){const [value,setValue]=React.useState(['已确认']);return <form onSubmit={event=>{event.preventDefault();window.saved=true;}}><TagInput label="标签" name="tag" value={value} onValueChange={setValue} required/><button type="submit">保存</button></form>}`);
 const form=page.locator('form');expect(await form.evaluate(node=>node.checkValidity())).toBe(true);await page.getByRole('button',{name:'保存',exact:true}).click();expect(await page.evaluate(()=>window.saved)).toBe(true);
 await page.getByRole('button',{name:'移除 已确认',exact:true}).click();expect(await form.evaluate(node=>node.checkValidity())).toBe(false);await expect(page.getByRole('textbox',{name:'标签',exact:true})).toBeFocused();
});
