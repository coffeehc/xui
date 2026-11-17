import {$createParagraphNode,$createTextNode,$getRoot,type SerializedEditorState,type CreateEditorArgs} from 'lexical';
import {createHeadlessEditor} from '@lexical/headless';
import {HeadingNode,QuoteNode} from '@lexical/rich-text';
import {ListNode,ListItemNode} from '@lexical/list';
import {LinkNode,AutoLinkNode} from '@lexical/link';
import {CodeNode,CodeHighlightNode} from '@lexical/code';
import {$convertFromMarkdownString,$convertToMarkdownString,TRANSFORMERS,type Transformer} from '@lexical/markdown';

/** 默认文档节点与编辑器、阅读器和服务端序列化共用；宿主扩展可追加节点。 */
export const richTextNodes:NonNullable<CreateEditorArgs['nodes']>=[HeadingNode,QuoteNode,ListNode,ListItemNode,LinkNode,AutoLinkNode,CodeNode,CodeHighlightNode];
export interface RichTextSerializationOptions {
 /** 自定义节点必须与保存文档的编辑器一致。 */
 nodes?:CreateEditorArgs['nodes'];
 /** Markdown 为规范化转换，自定义语法通过 Lexical transformer 扩展。 */
 transformers?:readonly Transformer[];
}
/** 创建无 DOM 的文档计算实例；不共享编辑状态，不持久化任何内容。 */
export function createDocumentEditor(options:RichTextSerializationOptions={}){
 return createHeadlessEditor({namespace:'xui-document',nodes:[...richTextNodes,...options.nodes??[]],onError:error=>{throw error;}});
}
/** 生成可持久化的 Lexical JSON，字符串只作为文本而非 HTML。 */
export function createRichTextState(text=''):SerializedEditorState {
 const editor=createDocumentEditor();editor.update(()=>{$getRoot().clear().append($createParagraphNode().append($createTextNode(text)));},{discrete:true});return editor.getEditorState().toJSON();
}
/** 纯服务端 Markdown 导入；不挂载浏览器编辑器或执行 HTML。 */
export function markdownToRichTextState(markdown:string,options:RichTextSerializationOptions={}):SerializedEditorState {
 const editor=createDocumentEditor(options);editor.update(()=>{$convertFromMarkdownString(markdown,[...options.transformers??TRANSFORMERS],undefined,true);},{discrete:true});return editor.getEditorState().toJSON();
}
/** 导出规范化 Markdown；不承诺原始空白或 Markdown 不支持的样式无损。 */
export function richTextStateToMarkdown(value:SerializedEditorState,options:RichTextSerializationOptions={}):string {
 const editor=createDocumentEditor(options);return editor.parseEditorState(value).read(()=>$convertToMarkdownString([...options.transformers??TRANSFORMERS],undefined,true));
}
/** 与表单 required 共用的文档文本投影，零字符按正常文本处理。 */
export function richTextPlainText(value:SerializedEditorState,options:RichTextSerializationOptions={}):string {
 const editor=createDocumentEditor(options);return editor.parseEditorState(value).read(()=>$getRoot().getTextContent());
}
/** 富文本链接限制为站内、片段与常用可导航协议，不接收凭据或控制字符。 */
export function safeRichTextURL(value:string):string|null {
 if(!value||/[\s\\\u0000-\u001f\u007f]/u.test(value))return null;
 try{const url=new URL(value,'https://xui.invalid');return ['http:','https:','mailto:','tel:'].includes(url.protocol)&&!url.username&&!url.password?value:null;}catch{return null;}
}
