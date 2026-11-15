import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { ChatMessage, ChatToolCalls, ChatComposer } from '@coffeehc/xui-react/chat';
import { CodeBlock } from '@coffeehc/xui-react/display';
import * as root from '@coffeehc/xui-react';

test('public conversation surfaces preserve literal source and unknown tool outcomes', () => {
  assert.equal(root.ChatMessage, ChatMessage);
  assert.equal(root.ChatComposer, ChatComposer);
  assert.equal(render(h(ChatToolCalls, { calls: [] })), '');
  assert.match(render(h(ChatToolCalls, { calls: [{ id: 'a', name: 'Check' }] })), /结果未知/);
  const markup = render(
    h(CodeBlock, { value: '{\n"x":"<tag>"\n}\n', language: 'json', highlightLines: [2], copy: true }),
  );
  assert.match(markup, /data-highlighted="true"/);
  assert.match(markup, /data-token="key"/);
  assert.match(markup, /&lt;tag&gt;/);
  assert.doesNotMatch(markup, /<tag>/);
  assert.throws(
    () => render(h(CodeBlock, { value: 'abc', tokenizeLine: () => [{ start: 0, end: 10, kind: 'key' }] })),
    /offsets/,
  );
});
