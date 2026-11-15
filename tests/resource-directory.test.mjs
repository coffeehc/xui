import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import * as root from '@coffeehc/xui-react';
import {TreeList} from '@coffeehc/xui-react/tree-list';
import {AvatarGroup} from '@coffeehc/xui-react/avatar';
import {Kbd, VisuallyHidden} from '@coffeehc/xui-react/display';
import {StatusDot} from '@coffeehc/xui-react/feedback';

test('目录树在折叠、空数据和相似 ID 下保持有效的 ARIA 引用', () => {
  assert.equal(root.TreeList, TreeList);
  const items = [{id:'a', label:'同名', children:[{id:'a-label',label:'同名'}]}];
  const props = {label:'目录',items,expandedIds:[],selectedId:'a-label',onSelect() {},onExpandedChange() {}};
  const closed = render(h(TreeList,props));
  assert.equal([...closed.matchAll(/role="treeitem"/g)].length,1);
  assert.ok(closed.includes('id="' + closed.match(/aria-activedescendant="([^"]+)"/)[1] + '"'));
  const open = render(h(TreeList,{...props,expandedIds:['a']}));
  const ids = [...open.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.match(open,/role="group"/);
  assert.doesNotMatch(render(h(TreeList,{...props,items:[]})), /aria-activedescendant|treeitem/);
  assert.throws(() => render(h(TreeList,{...props,items:[items[0],items[0]]})), /distinct/);
});

test('头像组收纳具名成员，阅读辅助组件公开名称和装饰语义', () => {
  assert.equal(root.AvatarGroup, AvatarGroup);
  assert.equal(root.StatusDot, StatusDot);
  assert.equal(root.Kbd, Kbd);
  assert.equal(root.VisuallyHidden, VisuallyHidden);
  const members = [{id:'a',name:'乔'}, {id:'b',name:'乔'}];
  const group = {members,label:'成员',maxVisible:1,overflowLabel:n => '其余' + n + '人'};
  assert.match(render(h(AvatarGroup,group)), /aria-label="其余1人"/);
  assert.doesNotMatch(render(h(AvatarGroup,{...group,members:members.slice(0,1)})), /其余/);
  assert.throws(() => render(h(AvatarGroup,{...group,maxVisible:0})), /positive/);
  assert.throws(() => render(h(AvatarGroup,{...group,members:[members[0],members[0]]})), /distinct/);
  assert.match(render(h(StatusDot,{label:'维护',tone:'warning'})), /role="img" aria-label="维护"/);
  assert.match(render(h(StatusDot)), /aria-hidden="true"/);
  assert.match(render(h(Kbd,{keys:['⌘','K'],label:'Command 加 K'})), /aria-label="Command 加 K"/);
  assert.throws(() => render(h(Kbd,{keys:[]})), /key names/);
});
