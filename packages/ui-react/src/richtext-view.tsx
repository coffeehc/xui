import * as React from 'react';
import {$getRoot,$isElementNode,$isTextNode,type LexicalNode,type SerializedEditorState,type SerializedLexicalNode} from 'lexical';
import {CodeBlock} from './code-block.js';
import {ErrorState} from './feedback.js';
import {createDocumentEditor,safeRichTextURL,type RichTextSerializationOptions} from './richtext-document.js';
import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';

export interface RichTextViewProps extends ComponentPresentationProps<'article'>,RichTextSerializationOptions {
 value:SerializedEditorState;label?:string;
 /** 自定义节点必须明确给出安全 React 投影；undefined 使用内置节点规则。 */
 renderNode?:(node:SerializedLexicalNode,children:React.ReactNode)=>React.ReactNode|undefined;
 errorLabel?:string;
}
/** 服务端安全的只读投影；不创建 contentEditable、全局 DOM 或隐藏编辑器。 */
export function RichTextView({value,label='正文',nodes,renderNode,errorLabel='无法显示此文档',controlSize,rootProps}:RichTextViewProps){
 const presentation=useComponentPresentation('richText',controlSize);
 const content=React.useMemo(()=>{
  try{
   const editor=createDocumentEditor({nodes});return {body:editor.parseEditorState(value).read(()=>{
    function render(node:LexicalNode):React.ReactNode {
     const key=node.getKey(),children=$isElementNode(node)?node.getChildren().map(render):null;
     const custom=renderNode?.(node.exportJSON(),children);if(custom!==undefined)return <React.Fragment key={key}>{custom}</React.Fragment>;
     if($isTextNode(node)){
      let result:React.ReactNode=node.getTextContent();
      for(const [format,tag]of [['bold','strong'],['italic','em'],['underline','u'],['strikethrough','s'],['code','code'],['subscript','sub'],['superscript','sup'],['highlight','mark']] as const)if(node.hasFormat(format))result=React.createElement(tag,null,result);
      return <React.Fragment key={key}>{result}</React.Fragment>;
     }
     const data=node.exportJSON() as SerializedLexicalNode&{tag?:string;url?:string;target?:string;listType?:string;start?:number;language?:string;checked?:boolean};
     switch(node.getType()){
      case 'root':return <React.Fragment key={key}>{children}</React.Fragment>;
      case 'paragraph':return <p key={key}>{children}</p>;
      case 'linebreak':return <br key={key}/>;
      case 'heading':{const tag=/^h[1-6]$/.test(data.tag??'')?data.tag!:'h2';return React.createElement(tag,{key},children);}
      case 'quote':return <blockquote key={key}>{children}</blockquote>;
      case 'list':return data.listType==='number'?<ol key={key} start={data.start}>{children}</ol>:<ul key={key}>{children}</ul>;
      case 'listitem':return <li key={key} data-checked={data.checked}>{children}</li>;
      case 'link':case 'autolink':{const href=safeRichTextURL(data.url??'');return href?<a key={key} href={href} target={data.target==='_blank'?'_blank':undefined} rel={data.target==='_blank'?'noopener noreferrer':undefined}>{children}</a>:<React.Fragment key={key}>{children}</React.Fragment>;}
      case 'code':return <CodeBlock key={key} value={node.getTextContent()} language={data.language}/>;
      default:throw new TypeError('A custom rich text node needs renderNode');
     }
    }
    return render($getRoot());
   })};
  }catch{return {error:true};}
 },[value,nodes,renderNode]);
 return presentation.wrap(<article {...presentation.root(rootProps,'xui-richtext xui-richtext-view')} aria-label={label}>{content.error?<ErrorState title={errorLabel}/>:content.body}</article>);
}
