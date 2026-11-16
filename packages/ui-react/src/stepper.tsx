import * as React from 'react';
import {cx,hasContent} from './shared.js';
import {Button} from './button.js';
import {compoundPart,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';

/** 步骤事实由宿主提供；current 与完成、错误状态相互独立。 */
export type StepperStatus='pending'|'complete'|'error';
export interface StepperStep {
 id:string;label:React.ReactNode;description?:React.ReactNode;icon?:React.ReactNode;
 status?:StepperStatus;statusLabel?:React.ReactNode;disabled?:boolean;
}
export interface StepperProps extends Omit<React.ComponentProps<'ol'>,'children'> {
 steps:readonly StepperStep[];
 /** 当前步骤的稳定 ID。null 表示没有当前步骤；不按数组位置推导完成状态。 */
 current:string|null;
 orientation?:'horizontal'|'vertical';controlSize?:ControlSize;disabled?:boolean;
 statusLabels?:Partial<Record<StepperStatus,React.ReactNode>>;
 /** 提供回调才生成步骤按钮，确认与页面切换继续由宿主负责。 */
 onStepChange?:(id:string)=>void;
}
const statusLabels={pending:'未开始',complete:'已完成',error:'失败'};
export function Stepper({steps,current,orientation='horizontal',controlSize,disabled,onStepChange,statusLabels:labels,className,...props}:StepperProps){
 const ids=new Set(steps.map(step=>step.id));
 if(ids.size!==steps.length||ids.has(''))throw new TypeError('Stepper requires distinct, nonempty step IDs');
 if(current!==null&&!ids.has(current))throw new RangeError('Stepper current ID must belong to steps');
 if(orientation!=='horizontal'&&orientation!=='vertical')throw new TypeError('Unknown Stepper orientation');
 if(steps.some(step=>step.status!==undefined&&!Object.hasOwn(statusLabels,step.status)))throw new TypeError('Unknown Stepper status');
 const size=useControlSize(controlSize),prefix=React.useId();
 return <ControlSizeProvider size={size}><ol role="list" {...props} {...compoundPart('stepper','root')} data-control-size={size} data-orientation={orientation} data-disabled={disabled||undefined} className={cx('xui-stepper',className)}>
  {steps.map((step,index)=>{
   const selected=step.id===current,locked=disabled||step.disabled,id=prefix+'-'+encodeURIComponent(step.id),description=hasContent(step.description),status=step.statusLabel??(step.status?(labels?.[step.status]??statusLabels[step.status]):undefined);
   const describedBy=[description&&id+'-description',hasContent(status)&&id+'-status'].filter(Boolean).join(' ')||undefined;
   const part=(name:'item'|'indicator'|'content'|'label'|'description'|'status'|'action')=>({...compoundPart('stepper',name),'data-control-size':size,'data-current':selected||undefined,'data-status':step.status,'data-disabled':locked||undefined,'data-invalid':step.status==='error'||undefined});
   return <li {...part('item')} key={step.id} aria-current={selected?'step':undefined} aria-disabled={locked||undefined}>
    <span {...part('indicator')} className="xui-step-number" aria-hidden="true">{hasContent(step.icon)?step.icon:index+1}</span>
    <div {...part('content')} className="xui-step-content">
     {onStepChange?<Button {...part('action')} variant="text" disabled={locked} aria-describedby={describedBy} onClick={()=>{if(!locked)onStepChange(step.id);}}><span {...part('label')}>{step.label}</span></Button>:<span {...part('label')}>{step.label}</span>}
     {description&&<div {...part('description')} id={id+'-description'} className="xui-help">{step.description}</div>}
     {hasContent(status)&&<span {...part('status')} id={id+'-status'} className="xui-help">{status}</span>}
    </div>
   </li>;
  })}
 </ol></ControlSizeProvider>;
}
