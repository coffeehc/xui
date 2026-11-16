import {useOverlay,type WithController,type OverlayController} from './interaction-hooks.js';
import {useDialogLayoutRef} from './dialog-layout.js';
import * as React from 'react';
import {AlertDialog as Base} from '@base-ui/react/alert-dialog';
import {Dialog} from './dialog.js';
import {branded} from './shared.js';
import {compoundPart,usePortalTheme,ControlSizeProvider,useControlSize,type ControlSize} from './foundation.js';
/** Requires a response; the host decides the action. Closing never executes the destructive operation. */
export const AlertDialog={...Base,Root,Title:Dialog.Title,Description:Dialog.Description,Body:Dialog.Body,Footer:Dialog.Footer,
  Content:function Content({className,ref,controlSize,...props}:React.ComponentProps<typeof Base.Popup>&{controlSize?:ControlSize}){
    const layoutRef=useDialogLayoutRef(ref),size=useControlSize(controlSize),theme={...usePortalTheme(),'data-control-size':size};
    return <ControlSizeProvider size={size}><Base.Portal><Base.Backdrop {...theme} {...compoundPart('dialog','backdrop')} className="xui-backdrop"/>
      <Base.Popup {...theme} {...props} {...compoundPart('dialog','popup')} style={{...theme.style,...props.style}} ref={layoutRef} className={branded('xui-layer xui-dialog xui-alert-dialog',className)}/>
    </Base.Portal></ControlSizeProvider>;
  },
};

export type AlertDialogRootProps<Payload=unknown>=WithController<React.ComponentProps<typeof Base.Root<Payload>>,'open'|'defaultOpen'|'onOpenChange',OverlayController>;
function Root<Payload>(props:AlertDialogRootProps<Payload>){
 const {controller,open,defaultOpen,onOpenChange,...rest}=props;
 const state=useOverlay({controller,open,defaultOpen,onOpenChange});
 return <Base.Root<Payload> {...rest} open={state.open} onOpenChange={state.onOpenChange}/>;
}
