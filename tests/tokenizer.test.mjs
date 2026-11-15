import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {Tokenizer} from '@coffeehc/xui-react/tokenizer';
import {Tokenizer as RootTokenizer} from '@coffeehc/xui-react';
import {Field} from '@coffeehc/xui-react/forms';

const props = {
  label:'来源', emptyLabel:'没有匹配', removeLabel:(label,id)=>label+' '+id,
  name:'sources', value:['old','b'], options:[{value:'a',label:'同名'},{value:'b',label:'同名'}],
  onValueChange(){throw Error('Rendering cannot change values');},
};

test('Tokenizer server output preserves IDs outside the current options, ordered form values and Field associations', () => {
  assert.equal(RootTokenizer,Tokenizer);
  const html=render(h(Field,{label:'来源',controlId:'sources',help:'选择多个来源',required:true},h(Tokenizer,props)));
  assert.match(html,/<label[^>]*for="sources"/);
  assert.match(html,/<input[^>]*role="combobox"[^>]*id="sources"[^>]*aria-describedby="sources-help"/);
  assert.match(html,/aria-required="true"/);
  assert.match(html,/aria-label="同名 b"/);
  assert.deepEqual([...html.matchAll(/type="hidden" name="sources" value="([^"]+)"/g)].map(match=>match[1]),['old','b']);
});

test('duplicate IDs are rejected even though duplicate display labels are supported', () => {
  assert.throws(()=>render(h(Tokenizer,{...props,value:['a','a']})),/unique selected IDs/);
  assert.throws(()=>render(h(Tokenizer,{...props,options:[props.options[0],props.options[0]]})),/unique option IDs/);
});
