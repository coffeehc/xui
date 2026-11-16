import * as React from 'react';
import {Drawer} from '@base-ui/react/drawer';
import {compoundPart,usePortalTheme} from './foundation.js';
import {branded} from './shared.js';

type Snap = Drawer.Root.SnapPoint;
const defaultPoints: Snap[] = [0.5,1];
const SnapContext = React.createContext<{points:Snap[]; current:Snap|null; change:(point:Snap|null)=>void} | null>(null);
export type BottomSheetRootProps = Omit<React.ComponentProps<typeof Drawer.Root>,'swipeDirection'|'onSnapPointChange'> & {
  onSnapPointChange?:(point:Snap|null)=>void;
};
function Root({snapPoints=defaultPoints, snapPoint, defaultSnapPoint,onSnapPointChange,...props}: BottomSheetRootProps) {
  if (!snapPoints.length || new Set(snapPoints).size !== snapPoints.length) throw new RangeError('BottomSheet requires distinct snap points');
  const [local,setLocal] = React.useState(defaultSnapPoint ?? snapPoints[0]);
  const proposed = snapPoint === undefined ? local : snapPoint;
  const current = proposed !== null && snapPoints.includes(proposed) ? proposed : snapPoints[0];
  function change(next:Snap|null) {
    if (snapPoint === undefined) setLocal(next ?? snapPoints[0]);
    onSnapPointChange?.(next);
  }
  return <SnapContext.Provider value={{points:snapPoints,current,change}}>
    <Drawer.Root {...props} swipeDirection="down" snapPoints={snapPoints} snapPoint={current} onSnapPointChange={change}/>
  </SnapContext.Provider>;
}
function Content({children,className,handleLabel='调整面板高度',...props}: React.ComponentProps<typeof Drawer.Popup> & {handleLabel?:string}) {
  const snap = React.useContext(SnapContext);
  if (!snap) throw new TypeError('BottomSheet.Content requires BottomSheet.Root');
  const theme = usePortalTheme();
  const index = snap.points.indexOf(snap.current!);
  return <Drawer.Portal><Drawer.Backdrop {...theme} {...compoundPart('bottomSheet','backdrop')} className="xui-backdrop"/>
    <Drawer.Viewport {...compoundPart('bottomSheet','viewport')} className="xui-bottom-viewport"><Drawer.Popup {...theme} {...props} {...compoundPart('bottomSheet','popup')} style={{...theme.style,...props.style}}
      className={branded('xui-layer xui-bottom-popup',className)}>
      {snap.points.length > 1 && <div {...compoundPart('bottomSheet','handle')} className="xui-bottom-handle" role="slider" tabIndex={0} aria-orientation="vertical"
        aria-label={handleLabel} aria-valuemin={1} aria-valuemax={snap.points.length} aria-valuenow={index+1}
        onKeyDown={event => {
          const keys:Record<string,number> = {ArrowUp:index+1,ArrowDown:index-1,Home:0,End:snap.points.length-1};
          if (Object.hasOwn(keys,event.key)) {
            event.preventDefault();
            snap.change(snap.points[Math.max(0,Math.min(snap.points.length-1,keys[event.key]))]);
          }
        }}/>}
      <Drawer.Content {...compoundPart('bottomSheet','body')} className="xui-bottom-body">{children}</Drawer.Content>
    </Drawer.Popup></Drawer.Viewport>
  </Drawer.Portal>;
}
export const BottomSheet = {Root,Trigger:(props:React.ComponentProps<typeof Drawer.Trigger>)=><Drawer.Trigger {...props} {...compoundPart('bottomSheet','trigger')}/>,Content,Title:(props:React.ComponentProps<typeof Drawer.Title>)=><Drawer.Title {...props} {...compoundPart('bottomSheet','title')}/>,Description:(props:React.ComponentProps<typeof Drawer.Description>)=><Drawer.Description {...props} {...compoundPart('bottomSheet','description')}/>,Close:(props:React.ComponentProps<typeof Drawer.Close>)=><Drawer.Close {...props} {...compoundPart('bottomSheet','close')}/>};
