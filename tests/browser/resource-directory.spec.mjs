import {test,expect} from '@playwright/test';
import {createFixture} from "./in-memory-fixture.mjs";

for (const width of [390,1280]) {
  test('在资源目录选择、折叠并查看负责人 ' + width, async ({page}) => {
    await page.setViewportSize({width,height:800});
    await page.goto('/foundations-v5-react/?directory');
    const tree = page.getByRole('tree',{name:'资源'});
    const item = name => tree.getByRole('treeitem',{name,exact:true});
    const detail = page.getByRole('region',{name:'资源详情'});
    const active = async name => expect(tree).toHaveAttribute('aria-activedescendant',await item(name).getAttribute('id'));
    await expect(item('API 网关')).toHaveAttribute('aria-selected','true');
    await expect(tree).toHaveAccessibleDescription('用方向键浏览，按 Enter 查看详情。');
    await tree.focus();
    await tree.press('ArrowDown');
    await active('消息队列');
    await expect(detail.getByRole('heading')).toHaveText('API 网关');
    await tree.press('Enter');
    await expect(detail.getByRole('heading')).toHaveText('消息队列');
    await expect(detail).toContainText('维护中');
    await expect(page.getByRole('status')).toHaveText('当前资源：消息队列');
    expect((await page.getByRole('status').boundingBox()).width).toBeLessThanOrEqual(1);
    await tree.press('ArrowLeft');
    await tree.press('ArrowLeft');
    await expect(item('应用服务')).toHaveAttribute('aria-expanded','false');
    await expect(item('消息队列')).toHaveCount(0);
    await tree.press('End');
    await tree.press('ArrowRight');
    await tree.press('ArrowRight');
    await active('值班手册');
    await tree.press('Space');
    await expect(detail.getByRole('heading')).toHaveText('值班手册');
    const group = detail.getByRole('group',{name:'负责人'});
    await expect(group.getByRole('img')).toHaveCount(2);
    const more = group.getByRole('button',{name:'查看另外 2 位负责人'});
    await more.focus();
    await more.press('Enter');
    const popup = page.getByRole('dialog',{name:'查看另外 2 位负责人'});
    await expect(popup.getByRole('listitem')).toHaveText(['贾宁','吴枫']);
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
    await page.getByRole('button',{name:'收起全部'}).click();
    await active('团队文档');
    await expect(detail.getByRole('heading')).toHaveText('值班手册');
    await item('应用服务').locator('[data-tree-toggle]').click();
    await tree.press('a');
    await active('API 网关');
    await item('消息队列').getByText('消息队列').click();
    await expect(tree).toBeFocused();
    await expect(detail.getByRole('heading')).toHaveText('消息队列');
    await expect(group.getByRole('button',{name:'查看另外 1 位负责人'})).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('RTL 树按方向展开，焦点停在同一棵树内', async ({page}) => {
  await page.goto('/foundations-v5-react/?directory');
  const tree = page.getByRole('tree');
  await tree.evaluate(node => { node.dir = 'rtl'; });
  await tree.focus();
  await tree.press('End');
  await tree.press('ArrowLeft');
  await expect(tree.getByRole('treeitem',{name:'团队文档'})).toHaveAttribute('aria-expanded','true');
  await tree.press('ArrowRight');
  await expect(tree.getByRole('treeitem',{name:'团队文档'})).toHaveAttribute('aria-expanded','false');
  await tree.press('Home');
  await tree.press('Tab');
  await expect(page.getByRole('button',{name:'查看另外 2 位负责人'})).toBeFocused();
});

test('目录首次加载、失败重试、收起期间回填和独立行操作', async ({page}) => {
  const fixture=createFixture("import {TreeList} from '@coffeehc/xui-react/tree-list';");
  await fixture(page,`function App(){
    const [node,setNode]=React.useState({id:'dir',label:'目录',expandable:true});
    const [expanded,setExpanded]=React.useState([]);
    window.expansions??=[];
    window.update=patch=>setNode(previous=>({...previous,...patch}));
    window.events??=[];
    return <TreeList label="文件树" items={[node]} expandedIds={expanded} onExpandedChange={ids=>{window.expansions.push(ids);setExpanded(ids);}}
      selectedId={null} onSelect={id=>window.events.push('select '+id)}
      onLoadChildren={n=>{window.events.push('load '+n.id);window.update({loadState:'loading'});}}
      onRowDoubleClick={n=>window.events.push('open '+n.id)}
      onRowContextMenu={(n,e)=>{e.preventDefault();window.events.push('menu '+n.id);}}
      renderRowActions={n=><button onClick={()=>window.events.push('action '+n.id)}>操作</button>}/>;
  }`);
  const tree=page.getByRole('tree'),dir=tree.getByRole('treeitem',{name:'目录',exact:true});
  await tree.press('ArrowRight');
  await expect(dir).toHaveAttribute('aria-busy','true');
  await tree.press('ArrowRight');
  await page.evaluate(()=>window.update({loadState:'error'}));
  await dir.getByRole('button',{name:'重试'}).click();
  await tree.press('ArrowLeft');
  await page.evaluate(()=>window.update({children:[{id:'file',label:'文件'}]}));
  await expect(dir).toHaveAttribute('aria-expanded','false');
  await dir.locator('[data-tree-toggle]').click();
  const file=tree.getByRole('treeitem',{name:'文件',exact:true});
  await file.getByText('文件').click();
  expect(await page.evaluate(()=>window.events.splice(0))).toEqual(['load dir','load dir','select file']);
  await file.getByText('文件').dblclick();
  await file.getByText('文件').click({button:'right'});
  await file.getByRole('button').press('Enter');
  await dir.getByText('目录',{exact:true}).click({button:'right'});
  await dir.getByRole('button',{name:'操作',exact:true}).first().dblclick();
  expect(await page.evaluate(()=>window.events)).toEqual(['select file','open file','menu file','action file','menu dir','action dir','action dir']);
  expect(await page.evaluate(()=>window.expansions)).toEqual([['dir'],[],['dir']]);
  await page.evaluate(()=>window.update({children:[]}));
  await expect(dir).not.toHaveAttribute('aria-expanded',/.+/);
  await tree.press('ArrowRight');
  expect(await page.evaluate(()=>window.events.filter(e=>e==='load dir').length)).toBe(0);
});

test('受控展开在初始挂载和宿主展开时各通知一次', async ({page}) => {
  const fixture=createFixture("import {TreeList} from '@coffeehc/xui-react/tree-list';");
  await fixture(page,`function App(){
    const [expanded,setExpanded]=React.useState(['artifacts']);
    const [states,setStates]=React.useState({});
    window.patch=(id,patch)=>setStates(previous=>({...previous,[id]:{...previous[id],...patch}}));
    window.expand=setExpanded;
    window.loads??=[];
    const items=['artifacts','src'].map(id=>({id,label:id,expandable:true,...states[id]}));
    return <React.StrictMode><TreeList label="工作区" items={items} expandedIds={expanded}
      onExpandedChange={setExpanded} selectedId={null} onSelect={()=>{}}
      onLoadChildren={node=>window.loads.push(node.id)}/></React.StrictMode>;
  }`);
  const item=id=>page.getByRole('treeitem',{name:id,exact:true});
  const loads=()=>page.evaluate(()=>window.loads);
  await expect.poll(loads).toEqual(['artifacts']);
  await page.getByRole('tree').press('ArrowRight');
  await page.evaluate(()=>window.patch('artifacts',{}));
  await page.evaluate(()=>window.expand(['artifacts','src']));
  await expect.poll(loads).toEqual(['artifacts','src']);
  await page.evaluate(()=>window.patch('artifacts',{loadState:'loading'}));
  await expect(item('artifacts')).toHaveAttribute('aria-busy','true');
  await page.evaluate(()=>window.expand(['src']));
  await expect(item('artifacts')).toHaveAttribute('aria-expanded','false');
  await page.evaluate(()=>window.expand(['src','artifacts']));
  await expect(item('artifacts')).toHaveAttribute('aria-expanded','true');
  await page.evaluate(()=>window.patch('artifacts',{loadState:'error'}));
  await item('artifacts').getByRole('button',{name:'重试'}).click();
  await expect.poll(loads).toEqual(['artifacts','src','artifacts']);
  await page.evaluate(()=>window.patch('artifacts',{children:[]}));
  await expect(item('artifacts')).not.toHaveAttribute('aria-expanded',/.+/);
  await page.getByRole('tree').press('ArrowRight');
  expect(await loads()).toEqual(['artifacts','src','artifacts']);
});
