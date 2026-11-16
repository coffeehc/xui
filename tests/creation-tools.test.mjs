import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import * as fields from '@coffeehc/xui-react/creation-fields';
import * as arrange from '@coffeehc/xui-react/arrange';
import * as media from '@coffeehc/xui-react/creative-media';
import {Countdown} from '@coffeehc/xui-react/time-display';
import * as root from '@coffeehc/xui-react';

test('12 项新增组件可由公开根与子入口消费',()=>{
  const names=['TagInput','DurationInput','TreeMultiSelect','SortableList','Masonry','Tour','ImageCompare','ImageCropper','SignaturePad','AudioPlayer','VideoPlayer','Countdown'];
  const entries={...fields,...arrange,...media,Countdown};
  for(const name of names)assert.equal(entries[name],root[name],name);
});
test('时长按总秒数提交并允许超过一天，空值不伪造零时长',()=>{
  const html=render(h(fields.DurationInput,{label:'有效期',value:90061,name:'duration',onValueChange(){}}));
  assert.match(html,/value="25"/);assert.match(html,/name="duration" value="90061"/);
  assert.match(render(h(fields.DurationInput,{label:'有效期',value:null,name:'duration',onValueChange(){}})),/name="duration" value=""/);
  for(const value of [-1,1.5,Infinity])assert.throws(()=>render(h(fields.DurationInput,{label:'有效期',value,onValueChange(){}})),/integer seconds/);
});
test('标签和树形多选提交独立身份并保留未知的历史值',()=>{
  const tags=render(h(fields.TagInput,{label:'主题',value:['春季','独家'],onValueChange(){},name:'tag'}));
  assert.equal((tags.match(/name="tag"/g)||[]).length,2);
  const tree=render(h(fields.TreeMultiSelect,{label:'频道',options:[{id:'all',label:'全部',children:[{id:'locked',label:'历史',disabled:true}]}],value:['locked','legacy'],onValueChange(){},name:'channel'}));
  assert.match(tree,/name="channel" value="legacy"/);assert.match(tree,/name="channel" value="locked"/);
  assert.throws(()=>render(h(fields.TreeMultiSelect,{label:'频道',options:[{id:'x',label:'甲'},{id:'x',label:'乙'}],value:[],onValueChange(){}})),/distinct/);
});
test('排序需要稳定身份，媒体几何拒绝越界和非数值',()=>{
  assert.throws(()=>render(h(arrange.SortableList,{label:'清单',items:['a','a'],itemKey:item=>item,renderItem:item=>item,onValueChange(){}})),/distinct/);
  assert.throws(()=>render(h(media.ImageCompare,{label:'对比',before:{src:'a',alt:'甲'},after:{src:'b',alt:'乙'},value:101,onValueChange(){}})),/0..100/);
  assert.throws(()=>render(h(media.ImageCropper,{label:'裁剪',src:'a',alt:'甲',value:{x:0.8,y:0,width:0.5,height:1},onValueChange(){}})),/normalized crop/);
  assert.doesNotMatch(render(h(media.ImageCropper,{label:'裁剪',src:'a',alt:'甲',value:{x:0,y:0,width:1,height:1},onValueChange(){}})),/NaN|Infinity/);
  assert.throws(()=>render(h(media.SignaturePad,{label:'签名',value:[[{x:NaN,y:0}]],onValueChange(){}})),/normalized/);
});
test('倒计时使用固定截止时刻并在到期后归零',()=>{
  const start=Date.UTC(2026,10,16);
  assert.match(render(h(Countdown,{until:start+90061000,now:start})),/>25:01:01</);
  assert.match(render(h(Countdown,{until:start,now:start+1})),/>00:00:00</);
  assert.match(render(h(Countdown,{until:start,now:start+1})),/dateTime="2026-11-16T00:00:00.000Z"/);
  assert.throws(()=>render(h(Countdown,{until:NaN})),/valid instant/);
});
test('播放器保留原生媒体语义、字幕与可访问名称',()=>{
  assert.match(render(h(media.AudioPlayer,{label:'旁白',src:'/voice.wav',transcript:'旁白正文'})),/<audio[^>]+controls=""[^>]+aria-label="旁白"/);
  const video=render(h(media.VideoPlayer,{label:'预告',src:'/film.webm'},h('track',{kind:'captions',src:'/captions.vtt',srcLang:'zh',label:'中文'})));
  assert.match(video,/<track kind="captions"/);assert.match(video,/aria-label="预告"/);
});
