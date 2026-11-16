import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement as h} from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {Fieldset, SelectableCard} from '@coffeehc/xui-react/forms';
import {Stepper} from '@coffeehc/xui-react/navigation';
import {Slider} from '@coffeehc/xui-react/slider';
import * as root from '@coffeehc/xui-react';

test('stepper keeps identities when reordered and supports a finished process', () => {
  assert.equal(root.Stepper, Stepper);
  const steps = [{id:'a',label:'Pick'}, {id:'b',label:'Review'}];
  const html = render(h(Stepper, {steps:steps.toReversed(), current:'b'}));
  assert.match(html, /<li\b[^>]*aria-current="step"[^>]*>.*?Review<\/span><\/div><\/li><li\b/);
  assert.doesNotMatch(render(h(Stepper,{steps,current:null})), /aria-current/);
  assert.throws(() => render(h(Stepper, {steps, current:'removed'})), /current ID/);
  assert.throws(() => render(h(Stepper, {steps:[steps[0],steps[0]], current:null})), /distinct/);
});

test('choice cards preserve native form data and single sliders have one input', () => {
  assert.equal(root.SelectableCard, SelectableCard);
  const html = render(h(Fieldset,{legend:'Send to'},h(SelectableCard,{
    label:'Email',description:'Primary address',type:'checkbox',name:'channel',value:'email',defaultChecked:true,
  })));
  assert.match(html, /type="checkbox"/);
  assert.match(html, /name="channel"/);
  assert.match(html, /checked=""/);
  const labelId = html.match(/aria-labelledby="([^"]+)"/)[1];
  const helpId = html.match(/aria-describedby="([^"]+)"/)[1];
  assert.ok(html.includes('id="'+labelId+'">Email</span>'));
  assert.ok(html.includes('id="'+helpId+'" class="xui-help">Primary address</span>'));
  assert.equal(root.Slider, Slider);
  const single = render(h(Slider.Root,{defaultValue:5,min:0,max:10,name:'volume',disabled:true},
    h(Slider.Label,null,'Volume'),h(Slider.Control,null,h(Slider.Track,null,h(Slider.Indicator)),h(Slider.Thumb,{index:0}))));
  assert.equal(single.match(/type="range"/g)?.length, 1);
  assert.match(single, /name="volume"/);
  assert.match(single, /disabled=""/);
});
