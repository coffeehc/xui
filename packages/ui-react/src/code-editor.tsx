import * as React from 'react';
import {EditorState,Compartment,Annotation,Transaction,type Extension} from '@codemirror/state';
import {EditorView,keymap,lineNumbers,highlightActiveLine,drawSelection} from '@codemirror/view';
import {history,historyKeymap,defaultKeymap,indentWithTab} from '@codemirror/commands';
import {HighlightStyle,syntaxHighlighting} from '@codemirror/language';
import {tags} from '@lezer/highlight';
import {Field} from './forms.js';
import {useControlledFormDefaults} from './controlled-form.js';
import {useCompoundValidity,type CompoundFieldPresentation} from './compound-field.js';
import {useComponentPresentation,type ComponentPresentationProps} from './component-presentation.js';
import {useField} from './field-context.js';
import {hasContent} from './shared.js';

export interface CodeEditorProps extends ComponentPresentationProps<'div'> {
 label:string;value:string;onValueChange:(value:string)=>void;name?:string;form?:string;
 disabled?:boolean;readOnly?:boolean;required?:boolean;requiredLabel?:string;
 /** 语言、补全、lint 等通过标准 CodeMirror 扩展接入，不持有另一份文档。 */
 extensions?:readonly Extension[];
 layout?:'bounded'|'fill';
 lineNumbers?:boolean;lineWrapping?:boolean;tabSize?:number;indentOnTab?:boolean;
 statusLabel?:(line:number,column:number)=>React.ReactNode;
 fieldProps?:CompoundFieldPresentation;ref?:React.Ref<EditorView>;
}
type FieldInfo=ReturnType<typeof useField>;
function applyField(view:EditorView|null,info:FieldInfo){if(!view)return;for(const [key,value]of Object.entries({id:info.id,'aria-required':info.required||undefined,'aria-invalid':info['aria-invalid'],'aria-describedby':info['aria-describedby']})){if(value===undefined)view.contentDOM.removeAttribute(key);else view.contentDOM.setAttribute(key,String(value));}}
function CodeFieldBridge({view,info}:{view:React.RefObject<EditorView|null>;info:React.RefObject<FieldInfo>}){const field=useField({});info.current=field;React.useLayoutEffect(()=>applyField(view.current,field));return null;}
const emptyExtensions: readonly Extension[] = [];
const external=Annotation.define<boolean>();
/** 通过 CodeMirror 公开主题扩展覆盖其无层默认样式，颜色仍只引用 xUI 语义 Token。 */
const editorTheme=EditorView.theme({
 '&':{font:'var(--font-weight-body) var(--font-size-body-sm)/var(--line-height-body-sm) var(--font-mono)',color:'var(--foreground)',backgroundColor:'var(--input-surface)'},
 '&.cm-focused':{outline:'none'},
 '.cm-scroller':{overflow:'auto',fontFamily:'inherit'},
 '.cm-content':{padding:'var(--space-control-gap) 0',caretColor:'var(--foreground)'},
 '.cm-content[aria-disabled=true]':{color:'var(--muted-foreground)',backgroundColor:'var(--muted)'},
 '.cm-line':{padding:'0 var(--space-content-gap)'},
 '.cm-gutters':{backgroundColor:'var(--layer-support)',color:'var(--muted-foreground)',border:'none',borderInlineEnd:'var(--line-width-surface) solid var(--surface-line)'},
 '.cm-activeLine,.cm-activeLineGutter':{backgroundColor:'var(--interaction-hover)'},
 '&.cm-focused .cm-selectionBackground,.cm-selectionBackground':{backgroundColor:'var(--interaction-selected)'},
 '.cm-cursor':{borderInlineStartColor:'var(--foreground)'},
});
const colors=HighlightStyle.define([{tag:[tags.keyword,tags.operatorKeyword],color:'var(--status-info-foreground)'},{tag:[tags.string,tags.regexp],color:'var(--status-success-foreground)'},{tag:[tags.number,tags.bool,tags.null],color:'var(--status-warning-foreground)'},{tag:[tags.comment,tags.meta],color:'var(--muted-foreground)'},{tag:[tags.function(tags.variableName),tags.typeName],color:'var(--action-primary)'}]);
/** CodeMirror 是唯一文档/选择/历史 owner；value 是宿主确认值，拒绝不伪装成保存成功。 */
export function CodeEditor({label,value,onValueChange,name,form,disabled,readOnly,required,requiredLabel='请填写代码',extensions=emptyExtensions,layout='bounded',lineNumbers:showNumbers=true,lineWrapping=false,tabSize=2,indentOnTab=false,statusLabel,fieldProps,controlSize,rootProps,ref}:CodeEditorProps){
 if(!Number.isInteger(tabSize)||tabSize<1||tabSize>16)throw new RangeError('CodeEditor tabSize must be an integer in 1..16');
 const presentation=useComponentPresentation('codeEditor',controlSize),root=React.useRef<HTMLDivElement>(null),host=React.useRef<HTMLDivElement>(null),view=React.useRef<EditorView|null>(null),id=React.useId();
 const a11y=React.useRef<FieldInfo>({id,required,'aria-invalid':undefined,'aria-describedby':undefined});
 const latest=React.useRef({value,onValueChange,disabled,readOnly,indentOnTab});latest.current={value,onValueChange,disabled,readOnly,indentOnTab};
 const [cursor,setCursor]=React.useState({line:1,column:1}),frame=React.useRef<number|undefined>(undefined),config=React.useMemo(()=>new Compartment(),[]),custom=React.useMemo(()=>new Compartment(),[]);
 const {help,labelActions,error,...fieldRoot}=fieldProps??{};
 useControlledFormDefaults(root);
 const validation=useCompoundValidity(required&&!value.trim()?requiredLabel:'',disabled,form,()=>view.current?.focus());
 const options=React.useMemo(()=>[EditorState.readOnly.of(!!(disabled||readOnly)),EditorView.editable.of(!disabled&&!readOnly),EditorState.tabSize.of(tabSize),showNumbers?lineNumbers():[],lineWrapping?EditorView.lineWrapping:[],indentOnTab?keymap.of([indentWithTab]):[]], [disabled,readOnly,tabSize,showNumbers,lineWrapping,indentOnTab]);
 const sync=()=>{const instance=view.current;if(!instance||instance.compositionStarted)return;const current=latest.current.value;if(instance.state.doc.toString()!==current)instance.dispatch({changes:{from:0,to:instance.state.doc.length,insert:current},selection:{anchor:Math.min(instance.state.selection.main.anchor,current.length),head:Math.min(instance.state.selection.main.head,current.length)},annotations:[external.of(true),Transaction.addToHistory.of(false)]});};
 const reconcile=()=>{cancelAnimationFrame(frame.current??0);frame.current=requestAnimationFrame(sync);};
 React.useLayoutEffect(()=>{
  const instance=new EditorView({parent:host.current!,state:EditorState.create({doc:latest.current.value,extensions:[config.of(options),custom.of(extensions),history(),keymap.of([...defaultKeymap,...historyKeymap]),drawSelection(),highlightActiveLine(),editorTheme,syntaxHighlighting(colors),EditorView.contentAttributes.of({id,'aria-label':label,'aria-multiline':'true'}),EditorView.domEventHandlers({compositionend:()=>{reconcile();},keydown:(event,current)=>{if(!event.isComposing&&event.keyCode!==229&&latest.current.indentOnTab&&event.key==='Escape'){current.setTabFocusMode(true);return true;}return false;},focus:(_event,current)=>{current.setTabFocusMode(false);}}),EditorView.updateListener.of(update=>{
   if(update.selectionSet||update.docChanged){const selection=update.state.selection.main,line=update.state.doc.lineAt(selection.head);setCursor({line:line.number,column:selection.head-line.from+1});}
   if(update.docChanged&&!update.transactions.some(transaction=>transaction.annotation(external))){if(!latest.current.disabled&&!latest.current.readOnly)latest.current.onValueChange(update.state.doc.toString());reconcile();}
  })]})});
  view.current=instance;applyField(instance,a11y.current);return()=>{cancelAnimationFrame(frame.current??0);instance.destroy();view.current=null;};
 },[]);
 React.useImperativeHandle(ref,()=>view.current!,[]);
 React.useLayoutEffect(()=>{
  const instance=view.current;
  if(instance && config.get(instance.state)!==options) instance.dispatch({effects:config.reconfigure(options)});
 },[config,options]);
 React.useLayoutEffect(()=>{
  const instance=view.current;
  if(!instance)return;
  const previous=custom.get(instance.state) as readonly Extension[];
  if(previous.length!==extensions.length || extensions.some((extension,index)=>extension!==previous[index])){
   instance.dispatch({effects:custom.reconfigure(extensions)});
  }
 },[custom,extensions]);
 React.useLayoutEffect(sync,[value]);
 React.useLayoutEffect(()=>{const instance=view.current;if(!instance)return;instance.contentDOM.setAttribute('aria-label',label);instance.contentDOM.setAttribute('aria-readonly',String(!!readOnly));instance.contentDOM.setAttribute('aria-disabled',String(!!disabled));instance.contentDOM.tabIndex=disabled?-1:0;},[disabled,readOnly,label]);
 return presentation.wrap(<div {...presentation.root(rootProps,'xui-code-editor')} ref={root} data-layout={layout} data-readonly={readOnly||undefined} data-disabled={disabled||undefined}>
  <Field.Root {...fieldRoot} controlId={id} required={required} invalid={Boolean(error||validation.error)}><CodeFieldBridge view={view} info={a11y}/><Field.Header><Field.Label onClick={()=>{if(!disabled)view.current?.focus();}}>{label}</Field.Label>{hasContent(labelActions)&&<Field.Actions>{labelActions}</Field.Actions>}</Field.Header><Field.Control><div {...presentation.part('viewport')} ref={host} className="xui-code-editor-viewport"/></Field.Control>{hasContent(help)&&<Field.Help>{help}</Field.Help>}<Field.Status tone="error">{validation.error||error}</Field.Status></Field.Root>
  <div {...presentation.part('status')} className="xui-help">{statusLabel?statusLabel(cursor.line,cursor.column):`行 ${cursor.line}，列 ${cursor.column}`}</div>{validation.control}{name&&<input type="hidden" name={name} form={form} value={value} disabled={disabled}/>}
 </div>);
}
