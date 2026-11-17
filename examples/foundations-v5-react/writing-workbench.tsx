import * as React from 'react';
import {Stack,Toolbar,PageHeader} from '@coffeehc/xui-react/layout';
import {RichTextEditor,RichTextView,markdownToRichTextState,richTextStateToMarkdown} from '@coffeehc/xui-react/richtext';
import {CodeBlock} from '@coffeehc/xui-react/display';
import {Button} from '@coffeehc/xui-react/button';
import {Checkbox} from '@coffeehc/xui-react/forms';
const initial=markdownToRichTextState('# 记录说明\n\n第一版 **正文**，支持列表与链接。\n\n- 待核对\n- 待提交');
export function WritingWorkbench(){
 const [draft,setDraft]=React.useState(initial),[saved,setSaved]=React.useState(initial),[readOnly,setReadOnly]=React.useState(false),[accept,setAccept]=React.useState(true),[fail,setFail]=React.useState(true),[feedback,setFeedback]=React.useState(''),[markdown,setMarkdown]=React.useState('');
 return <Stack paddingInline="section" paddingBlock="section"><PageHeader title="记录正文编辑"/><Toolbar><Checkbox label="只读" checked={readOnly} onChange={event=>setReadOnly(event.target.checked)}/><Checkbox label="接受编辑" checked={accept} onChange={event=>setAccept(event.target.checked)}/><Checkbox label="模拟保存失败" checked={fail} onChange={event=>setFail(event.target.checked)}/></Toolbar><form onSubmit={event=>{event.preventDefault();if(fail)setFeedback('保存失败，草稿已保留');else{setSaved(draft);setFeedback('正文已保存');}}} onReset={()=>{setDraft(saved);setFeedback('已恢复保存的正文');}}><RichTextEditor label="正文" name="body" value={draft} required readOnly={readOnly} fieldProps={{help:'保存后，阅读区显示确认的正文'}} onValueChange={next=>{if(accept)setDraft(next);}}/><Toolbar><Button type="submit" disabled={readOnly}>保存正文</Button><Button type="reset" variant="secondary">恢复已保存</Button><Button variant="text" onClick={()=>setMarkdown(richTextStateToMarkdown(draft))}>导出 Markdown</Button><span role="status">{feedback}</span></Toolbar></form><RichTextView value={saved} label="已保存正文"/>{markdown&&<CodeBlock aria-label="Markdown 导出" value={markdown} language="markdown"/>}</Stack>;
}
