import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {Timestamp,Timer} from '@coffeehc/xui-react/time-display';
import {DateRangeInput} from '@coffeehc/xui-react/date-fields';
import {ClickableCard} from '@coffeehc/xui-react/action-group';
import {Resizable} from '@coffeehc/xui-react/panels';
import {Citation} from '@coffeehc/xui-react/reading';
import {AspectRatio,Overlay} from '@coffeehc/xui-react/media-viewer';

test('相对时刻保留绝对时间与时区，计时器可以定格和跨日', () => {
  const epoch = Date.UTC(2026,10,16,0,0,0);
  const stamp = render(h(Timestamp,{value:epoch,relative:true,locale:'en-US',timeZone:'Asia/Tokyo',now:epoch+120000}));
  assert.match(stamp,/2026-11-16T00:00:00.000Z/);
  assert.match(stamp,/aria-label="[^"]*9:00:00/);
  assert.match(stamp,/>2 minutes ago</);
  assert.match(render(h(Timer,{start:epoch,end:epoch+90061000})),/dateTime="PT90061S">25:01:01/i);
  assert.throws(() => render(h(Timestamp,{value:NaN})), /valid instant/);
});

test('范围两端有独立名字，保留倒置草稿且关联到同一错误', () => {
  const html = render(h(DateRangeInput,{label:'期间',startName:'from',endName:'to',value:{start:'2026-11-16',end:'2026-11-01'},onValueChange(){}}));
  assert.match(html,/结束日期应晚于或等于开始日期/);
  const inputs = [...html.matchAll(/<input[^>]+>/g)].map(x=>x[0]);
  assert.equal(inputs.length,2);
  assert.match(inputs[0], /name="from"/); assert.match(inputs[1], /name="to"/);
  const ids = inputs.map(input => input.match(/aria-describedby="([^"]+)"/)[1]);
  assert.equal(ids[0],ids[1]); assert.ok(html.includes('id="'+ids[0]+'"'));
});
test('可操作卡片保留并列的原生控件，引用按来源决定是否生成链接', () => {
  const html=render(h(ClickableCard,{href:'#report',title:'摘要'},h('button',{},'固定')));
  assert.match(html,/<a[^>]+href="#report"[^>]*>摘要<\/a>/);
  assert.match(html,/<button>固定<\/button>/);
  assert.match(render(h(Citation,{href:'#notes'},'说明')),/<a /);
  assert.doesNotMatch(render(h(Citation,{href:'javascript:void(0)'},'说明')),/<a /);
});
test('媒体坐标和分栏百分比不接受无效几何', () => {
  assert.throws(() => render(h(AspectRatio,{ratio:0})), /positive/);
  assert.throws(() => render(h(Overlay,{point:{x:1,y:101}})), /percentages/);
  assert.throws(() => render(h(Resizable,{label:'宽度',min:60,max:20})), /bounds/);
  assert.match(render(h(Resizable,{label:'宽度',value:250,min:20,max:85,first:'A',second:'B'})),/aria-valuenow="85"/);
});
