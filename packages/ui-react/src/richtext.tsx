import * as React from 'react';
import {$getRoot,$getSelection,$isRangeSelection,defineExtension,FORMAT_TEXT_COMMAND,UNDO_COMMAND,REDO_COMMAND,CAN_UNDO_COMMAND,CAN_REDO_COMMAND,COMMAND_PRIORITY_LOW,$createParagraphNode,type LexicalEditor,type SerializedEditorState,type CreateEditorArgs,type AnyLexicalExtensionArgument,type TextFormatType} from 'lexical';
import {LexicalExtensionComposer} from '@lexical/react/LexicalExtensionComposer';
import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext';
import {ContentEditable} from '@lexical/react/LexicalContentEditable';
import {$setBlocksType} from '@lexical/selection';
import {RichTextExtension,$createHeadingNode,$createQuoteNode} from '@lexical/rich-text';
import {HistoryExtension} from '@lexical/history';
import {ListExtension,INSERT_ORDERED_LIST_COMMAND,INSERT_UNORDERED_LIST_COMMAND,REMOVE_LIST_COMMAND} from '@lexical/list';
import {LinkExtension} from '@lexical/link';
import {CodeExtension,$createCodeNode} from '@lexical/code';
import {Button} from './button.js';
import {Toolbar} from './layout.js';
import {Field} from './forms.js';
import {useCompoundValidity,type CompoundFieldPresentation} from './compound-field.js';
import {useControlledFormDefaults} from './controlled-form.js';
import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import {richTextNodes,richTextPlainText} from './richtext-document.js';
import {useField} from './field-context.js';
import {hasContent} from './shared.js';
import {compoundPart} from './foundation.js';
export {RichTextView,type RichTextViewProps} from './richtext-view.js';
export {createRichTextState,markdownToRichTextState,richTextStateToMarkdown,richTextPlainText,type RichTextSerializationOptions} from './richtext-document.js';

export interface RichTextEditorProps extends ComponentPresentationProps<'div'> {
 label:string;value:SerializedEditorState;
 /** 文档 JSON 由宿主确认；编辑器实例仍是唯一交互状态 owner。 */
 onValueChange:(value:SerializedEditorState,editor:LexicalEditor)=>void;
 name?:string;form?:string;disabled?:boolean;readOnly?:boolean;required?:boolean;requiredLabel?:string;
 placeholder?:string;errorLabel?:string;onError?:(error:Error)=>void;ref?:React.Ref<LexicalEditor>;
 /** nodes/extensions 为挂载期配置，改变它们时需由宿主显式换 key。 */
 nodes?:CreateEditorArgs['nodes'];extensions?:readonly AnyLexicalExtensionArgument[];
 plugins?:React.ReactNode;toolbar?:React.ReactNode|false;fieldProps?:CompoundFieldPresentation;
}
const externalTag='xui-richtext-external';
/** 编辑、历史、选择和插件全部使用同一 Lexical Extension editor。 */
export function RichTextEditor({label,value,onValueChange,name,form,disabled,readOnly,required,requiredLabel='请填写正文',placeholder='',errorLabel='无法读取此文档',onError,ref,nodes,extensions,plugins,toolbar,fieldProps,controlSize,rootProps}:RichTextEditorProps){
 const presentation=useComponentPresentation('richText',controlSize),root=React.useRef<HTMLDivElement>(null),editorRef=React.useRef<LexicalEditor|null>(null),id=React.useId();
 const {help,labelActions,error:fieldError,...fieldRoot}=fieldProps??{};
 const [failed,setFailed]=React.useState(false),latestError=React.useRef(onError);latestError.current=onError;
 const [extension]=React.useState(()=>defineExtension({name:'xui-richtext',namespace:id,nodes:[...richTextNodes,...nodes??[]],theme:{paragraph:'xui-richtext-paragraph',quote:'xui-blockquote',text:{bold:'xui-richtext-bold',italic:'xui-richtext-italic',underline:'xui-richtext-underline',strikethrough:'xui-richtext-strike',code:'xui-code'},list:{ul:'xui-richtext-list',ol:'xui-richtext-list'}},dependencies:[RichTextExtension,HistoryExtension,ListExtension,LinkExtension,CodeExtension,...extensions??[]],onError:error=>{latestError.current?.(error);setFailed(true);}}));
 let invalidDocument=false,validity=failed?errorLabel:'';try{const text=richTextPlainText(value,{nodes});if(required&&!text.trim())validity=requiredLabel;}catch{invalidDocument=true;validity=errorLabel;}
 const validation=useCompoundValidity(validity,disabled,form,()=>editorRef.current?.focus());useControlledFormDefaults(root);
 React.useImperativeHandle(ref,()=>editorRef.current!,[]);
 return presentation.wrap(<div {...presentation.root(rootProps,'xui-richtext')} ref={root} data-readonly={readOnly||undefined} data-disabled={disabled||undefined}>
  <Field.Root {...fieldRoot} controlId={id} required={required} invalid={Boolean(invalidDocument||failed||validation.error||fieldError)}><Field.Header><Field.Label onClick={()=>{if(!disabled)editorRef.current?.focus();}}>{label}</Field.Label>{hasContent(labelActions)&&<Field.Actions>{labelActions}</Field.Actions>}</Field.Header>
   <LexicalExtensionComposer extension={extension} contentEditable={null}>
    <EditorBridge invalidDocument={invalidDocument} value={value} onValueChange={onValueChange} readOnly={readOnly} disabled={disabled} onError={error=>{latestError.current?.(error);setFailed(true);}} onReady={editor=>{editorRef.current=editor;}} onValid={()=>setFailed(false)}/>
    {toolbar!==false&&(toolbar??<RichTextEditorToolbar/>)}
    <Field.Control><EditorSurface {...presentation.part('editor')} id={id} aria-label={label} aria-readonly={readOnly||undefined} aria-disabled={disabled||undefined} aria-invalid={Boolean(invalidDocument||failed||validation.error)||undefined} tabIndex={disabled?-1:0} className="xui-richtext-editor" aria-placeholder={placeholder} placeholder={<span {...presentation.part('placeholder')} className="xui-richtext-placeholder">{placeholder}</span>}/></Field.Control>
    {plugins}
   </LexicalExtensionComposer>
   {hasContent(help)&&<Field.Help>{help}</Field.Help>}<Field.Status tone="error">{invalidDocument||failed?errorLabel:validation.error||fieldError}</Field.Status>
  </Field.Root>{validation.control}{name&&<input type="hidden" name={name} form={form} value={JSON.stringify(value)} disabled={disabled}/>}
 </div>);
}
function EditorBridge({value,onValueChange,readOnly,disabled,invalidDocument,onError,onReady,onValid}:Pick<RichTextEditorProps,'value'|'onValueChange'|'readOnly'|'disabled'>&{invalidDocument:boolean;onError:(error:Error)=>void;onReady:(editor:LexicalEditor)=>void;onValid:()=>void}){
 const [editor]=useLexicalComposerContext(),latest=React.useRef({value,onValueChange,readOnly,disabled,invalidDocument,onError,onValid});latest.current={value,onValueChange,readOnly,disabled,invalidDocument,onError,onValid};
 const frame=React.useRef<number|undefined>(undefined),mounted=React.useRef(false);
 const sync=()=>{
  if(latest.current.invalidDocument){editor.setEditable(false);return;}
  if(editor.isComposing())return;
  try{const parsed=editor.parseEditorState(latest.current.value),serialized=JSON.stringify(parsed.toJSON());if(JSON.stringify(editor.getEditorState().toJSON())!==serialized){const focused=editor.getRootElement()?.contains(editor.getRootElement()?.ownerDocument.activeElement??null);editor.setEditorState(parsed,{tag:externalTag});if(focused)editor.update(()=>{$getRoot().selectEnd();},{tag:externalTag});}editor.setEditable(!latest.current.disabled&&!latest.current.readOnly);latest.current.onValid();}
  catch(error){editor.setEditable(false);latest.current.onError(error instanceof Error?error:new Error('Invalid rich text document'));}
 };
 React.useLayoutEffect(()=>{onReady(editor);sync();},[editor,value,readOnly,disabled,invalidDocument]);
 React.useLayoutEffect(()=>{
  mounted.current=true;
  const reconcile=()=>{cancelAnimationFrame(frame.current??0);frame.current=requestAnimationFrame(()=>{if(mounted.current)sync();});};
  const unregister=editor.registerUpdateListener(({editorState,tags,dirtyElements,dirtyLeaves})=>{
   if(tags.has(externalTag)||!dirtyElements.size&&!dirtyLeaves.size)return;
   if(!latest.current.invalidDocument&&!latest.current.readOnly&&!latest.current.disabled)latest.current.onValueChange(editorState.toJSON(),editor);
   reconcile();
  });
  const unregisterRoot=editor.registerRootListener((node,previous)=>{previous?.removeEventListener('compositionend',reconcile);node?.addEventListener('compositionend',reconcile);});
  return()=>{mounted.current=false;cancelAnimationFrame(frame.current??0);unregister();unregisterRoot();editor.getRootElement()?.removeEventListener('compositionend',reconcile);};
 },[editor]);
 return null;
}
export interface RichTextEditorToolbarProps {labels?:Partial<Record<TextFormatType|'undo'|'redo'|'bulletList'|'numberList'|'paragraph'|'heading1'|'heading2'|'quote'|'codeBlock',string>>;children?:React.ReactNode}
/** 格式命令直达 Lexical；自定义工具栏也可使用标准 Lexical context/commands。 */
export function RichTextEditorToolbar({labels,children}:RichTextEditorToolbarProps){
 const [editor]=useLexicalComposerContext(),[formats,setFormats]=React.useState<readonly TextFormatType[]>([]),[editable,setEditable]=React.useState(editor.isEditable()),[undo,setUndo]=React.useState(false),[redo,setRedo]=React.useState(false);
 React.useLayoutEffect(()=>{
  setEditable(editor.isEditable());
  const read=()=>editor.getEditorState().read(()=>{const selection=$getSelection();setFormats($isRangeSelection(selection)?(['bold','italic','underline','strikethrough','code'] as const).filter(format=>selection.hasFormat(format)):[]);});
  return (()=>{const off=[editor.registerUpdateListener(read),editor.registerEditableListener(setEditable),editor.registerCommand(CAN_UNDO_COMMAND,value=>{setUndo(value);return false;},COMMAND_PRIORITY_LOW),editor.registerCommand(CAN_REDO_COMMAND,value=>{setRedo(value);return false;},COMMAND_PRIORITY_LOW)];read();return()=>off.forEach(dispose=>dispose());})();
 },[editor]);
 const command=<T,>(type:import('lexical').LexicalCommand<T>,payload:T)=>{if(editor.isEditable()){editor.dispatchCommand(type,payload);editor.focus();}};
 const block=(create:()=>import('lexical').ElementNode)=>{if(!editor.isEditable())return;editor.update(()=>{const selection=$getSelection();if($isRangeSelection(selection))$setBlocksType(selection,create);});editor.focus();};
 return <Toolbar {...compoundPart('richText','toolbar')} aria-label="正文格式"><Button {...compoundPart('richText','tool')} variant="text" disabled={!editable||!undo} onMouseDown={event=>event.preventDefault()} onClick={()=>command(UNDO_COMMAND,undefined)}>{labels?.undo??'撤销'}</Button><Button {...compoundPart('richText','tool')} variant="text" disabled={!editable||!redo} onMouseDown={event=>event.preventDefault()} onClick={()=>command(REDO_COMMAND,undefined)}>{labels?.redo??'重做'}</Button>
  {(['bold','italic','underline','strikethrough','code'] as const).map(format=><Button {...compoundPart('richText','tool')} key={format} variant="text" disabled={!editable} aria-pressed={formats.includes(format)} onMouseDown={event=>event.preventDefault()} onClick={()=>command(FORMAT_TEXT_COMMAND,format)}>{labels?.[format]??({bold:'粗体',italic:'斜体',underline:'下划线',strikethrough:'删除线',code:'行内代码'})[format]}</Button>)}
  <Button {...compoundPart('richText','tool')} variant="text" disabled={!editable} onMouseDown={event=>event.preventDefault()} onClick={()=>command(INSERT_UNORDERED_LIST_COMMAND,undefined)}>{labels?.bulletList??'项目列表'}</Button><Button {...compoundPart('richText','tool')} variant="text" disabled={!editable} onMouseDown={event=>event.preventDefault()} onClick={()=>command(INSERT_ORDERED_LIST_COMMAND,undefined)}>{labels?.numberList??'编号列表'}</Button><Button {...compoundPart('richText','tool')} variant="text" disabled={!editable} onMouseDown={event=>event.preventDefault()} onClick={()=>{command(REMOVE_LIST_COMMAND,undefined);block($createParagraphNode);}}>{labels?.paragraph??'普通段落'}</Button><Button {...compoundPart('richText','tool')} variant="text" disabled={!editable} onMouseDown={event=>event.preventDefault()} onClick={()=>block(()=>$createHeadingNode('h1'))}>{labels?.heading1??'一级标题'}</Button><Button {...compoundPart('richText','tool')} variant="text" disabled={!editable} onMouseDown={event=>event.preventDefault()} onClick={()=>block(()=>$createHeadingNode('h2'))}>{labels?.heading2??'二级标题'}</Button><Button {...compoundPart('richText','tool')} variant="text" disabled={!editable} onMouseDown={event=>event.preventDefault()} onClick={()=>block($createQuoteNode)}>{labels?.quote??'引用'}</Button><Button {...compoundPart('richText','tool')} variant="text" disabled={!editable} onMouseDown={event=>event.preventDefault()} onClick={()=>block(()=>$createCodeNode())}>{labels?.codeBlock??'代码块'}</Button>{children}
 </Toolbar>;
}

/** 将富文本的真实编辑面接入统一字段描述与校验。 */
function EditorSurface(props:React.ComponentProps<typeof ContentEditable>){
 const {required,...field}=useField(props);
 return <ContentEditable {...props} {...field} aria-required={required||undefined}/>;
}
