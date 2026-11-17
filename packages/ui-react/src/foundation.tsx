import * as React from 'react';
/** Shared visual size. Native input size keeps its HTML character-width meaning. */
export type ControlSize = 'sm' | 'default' | 'lg';
/** Public spacing roles, resolved against the current theme. */
export type Space = 'none' | 'text' | 'control' | 'content' | 'section';
/** Theme variables remain live CSS values in the current scope and its portals. */
export type ThemeStyle = React.CSSProperties & {
    [name: `--${string}`]: string | number | undefined;
};
const SizeContext = React.createContext<ControlSize>('default');
const ThemeContext = React.createContext<{
    name?: string;
    style?: ThemeStyle;
}>({});
/** Supplies a local default without overriding explicit control sizes. */
export function ControlSizeProvider({ size, children }: {
    size: ControlSize;
    children: React.ReactNode;
}) {
    return <SizeContext.Provider value={size}>{children}</SizeContext.Provider>;
}
export function useControlSize(size?: ControlSize): ControlSize {
    const inherited = React.useContext(SizeContext);
    return size ?? inherited;
}
/** Projects only presentation into public portal roots. React retains lifecycle ownership. */
export function usePortalTheme() {
    const theme = React.useContext(ThemeContext);
    const size = useControlSize();
    return { 'data-xui-theme': theme.name, 'data-control-size': size, style: theme.style };
}
/** A local theme also follows its React descendants into menus, dialogs and sheets. */
export function ThemeScope({ name, style, children, ...props }: Omit<React.ComponentProps<'div'>, 'style'> & {
    name: string;
    style?: ThemeStyle;
}) {
    if (!/^[a-z][a-z0-9-]*$/.test(name))
        throw new TypeError('ThemeScope name must be a lowercase CSS identifier');
    const parent = React.useContext(ThemeContext);
    const variables = Object.fromEntries(Object.entries({ ...parent.style, ...style }).filter(([key]) => key.startsWith('--'))) as ThemeStyle;
    const theme = { name, style: variables };
    return <ThemeContext.Provider value={theme}><div {...props} data-xui-theme={name} style={style}>{children}</div></ThemeContext.Provider>;
}
export function spaceValue(space: Space): string {
    return space === 'none' ? '0' : `var(--space-${space}-gap)`;
}
const overlayParts = ['popup', 'backdrop', 'header', 'title', 'description', 'body', 'footer', 'closeButton'] as const;
const choiceParts=['root','control','body','label','description'] as const;
const componentParts = {
    richText:['root','editor','placeholder','toolbar','tool'],
    codeEditor:['root','viewport','status'],
    emojiPicker:['root','group','option'],
    comments:['root','comment','replies','actions','input','submit','feedback'],
    schedule:['root','toolbar','grid','day','date','events','event','empty'],
    logStream:['root','toolbar','viewport','entry','time','level','message','empty'],
    chart:['root','region','content','legend','legendItem','swatch','viewport','yAxis','axisMeasure','tick','plot','grid','series','line','area','point','bar','xAxis','category','inspection','placeholder','dataToggle','dataTable','slice','number'],
    table:['root','container','caption','head','body','row','headerCell','cell','expandedRow','expandButton','sortButton'],
    nav:['root','item'],
    carousel:['root','controlsSlot','controls','previous','next','playback','indicators','indicator','viewport','slide','placeholder','status'],
    icon:['root'],
    separator:['root'],
    tag:['root','label','remove'],
    image:['root','content','placeholder'],
    overflowText:['root','content'],
    typography:['heading','text','link','code'],
    linkedText:['root'],
    kbd:['root','key'],
    metricCard:['root','content','header','label','marker','value'],
    clickableCard:['root','action','content'],
    buttonGroup:['root','button'],
    copyable:['root','value','copy','status'],
    bottomSheet:['backdrop','viewport','popup','handle','body','title','description','trigger','close'],
    overflowList:['root','item','overflow'],
    searchToolbar:['root','row','search','filters','actions','controls','trigger','advanced'],
    highlight:['mark'],
    divider:['root','label'],
    timeline:['root','item','indicator','content','title','time','body'],
    comment:['root','avatar','content','header','author','time','body','actions'],
    expandableText:['root','body','toggle'],
    fileCard:['root','name','size','progress','error','remove'],
    swipeActions:['root','content','trigger','actions','action'],
    snapPaging:['root','viewport','page','actions','previous','summary','next'],
    mobileNav:['root','item','icon','label'],
    affix:['root'],
    backToTop:['root'],
    infiniteScroll:['root','sentinel','status','load'],
    virtualList:['root','space','item'],
    sortableList:['root','list','item','content','actions','previous','next','status'],
    masonry:['root','item'],
    tour:['root','header','title','body','unavailable','footer','previous','summary','next','highlight'],
    imageCompare:['root','viewport','before','after','slider'],
    imageCropper:['root','stage','image','selection','fields','field','export','error'],
    signaturePad:['root','help','surface','canvas','stroke','cursor','actions','undo','clear'],
    audioPlayer:['root','caption','media','error','transcript'],
    videoPlayer:['root','caption','media','error','transcript'],
    aspectRatio:['root'],
    overlay:['root'],
    thumbnail:['root','image','open','remove'],
    lightbox:['root','header','title','body','image','footer','previous','summary','next'],
    formRepeater:['root','row','content','remove','add'],
    keyValueEditor:['root','fields','key','value'],
    jsonEditor:['root','field','input','actions','format','apply'],
    diffViewer:['root','summary','table','row','oldLine','newLine','change','line','noNewline'],
    qrCode:['root','image','caption'],
    barcode:['root','viewport','image','caption','value'],
    kanban:['root','column','heading','count','cards','card','move','status'],
    notificationCenter:['trigger','root','header','title','markAll','feedback','list','item','itemHeader','itemTitle','badge','description','time','markRead'],
    markdown:['root'],
    blockquote:['root','quote','attribution'],
    citation:['root','link'],
    indicator:['root'],
    timestamp:['root'],
    timer:['root'],
    countdown:['root'],
    combobox:['input','trigger','clear','inputGroup','popup','list','item','itemIndicator','group','groupLabel','empty','chips','chip','chipRemove','arrow'],
    groupedCombobox:['root','input','controls','groupTrigger','groupLabel','list','group','item','feedback','pages'],
    commandPicker:['root','input','empty','list','group','item','indicator','selected','token'],
    complexSelector:['root','trigger','value','popup','title','body'],
    accordion:['root','item','header','trigger','panel'],
    toggleGroup:['root','item'],
    avatar:['root','image','fallback'],
    avatarGroup:['root','member','overflowTrigger','popup','list','memberName'],
    card:['root','header','heading','icon','title','trailing','badge','actions','content','description','body','footer','meta','footerActions'],
    cardGroup:['root','tools','body','items','item','placeholder','footer'],
    scrollArea:['root','viewport','content'],
    toast:['viewport','root','icon','content','title','description','actions','action','close','positioner','arrow'],
    disclosure:['root','trigger','label','indicator','content'],
    breadcrumbs:['root','list','item','link','current','separator','label','icon','overflowTrigger'],
    outline:['root','list','item','link'],
    topNav:['root','list','item','trigger','content','columns','column','heading','links','link','popup','viewport'],
    popover:['trigger','popup','title','description','arrow'],
    tooltip:['trigger','popup','arrow'],
    hoverCard:['trigger','popup','arrow'],
    infoTip:['trigger','content','icon'],
    cascader:['root','levels','select'],
    transfer:['root','columns','panel','heading','search','options','option','actions','add','remove','empty'],
    colorPicker:['root','controls','input','value','swatch'],
    rating:['root','item','control','icon'],
    otpInput:['root','input','slots','slot'],
    editableText:['root','editor','input','trigger','save','cancel'],
    mentionsInput:['root','input','suggestions','option'],
    tagInput:['root','tags','tag','input','add'],
    durationInput:['root','fields','unit','label','input'],
    treeMultiSelect:['root','trigger','value','popup','tree','item','option','done'],
    dateTimePicker:['root','fields','input','trigger','clear','error','popup','title','calendar','time','actions','apply','cancel'],
    surface:['root'],alert:['root','icon','content','heading','body','actions'],badge:['root'],statusDot:['root'],skeleton:['root'],spinner:['root'],progress:['root'],
    loadingState:['root','icon','label'],emptyState:['root','icon','title','description','actions'],errorState:['root','icon','title','description','actions','retryButton'],
    dataRegion:['root','feedback'],result:['root','icon','title','description','actions'],
    stepper:['root','item','indicator','content','label','description','status','action'],
    pagination:['root','previous','next','first','last','pages','page','ellipsis','summary','jump','jumpLabel','jumpInput','jumpButton','error'],
    checkbox:choiceParts,radio:choiceParts,switch:choiceParts,selectableCard:choiceParts,
    checkboxGroup:['root','options','unknown','selectAll'],radioGroup:['root','options','unknown'],
    slider:['root','label','value','control','track','indicator','thumb'],
    numberInput:['root','input','decrement','increment','error'],
    calendar:['root','header','month','previousButton','nextButton','grid','weekday','day','clearButton'],
    dateRange:['root','fields','error','actions','calendarTrigger','clearButton'],
    treeList:['root','item','row','toggle','label','group'],
    upload:['root','label','picker','selectButton','hint','list','file','info','filename','metadata','status','progress','fileActions','feedback','result','actions','uploadButton'],
    resizable:['root','firstPane','handle','secondPane'],
    filterBuilder: ['root','condition','actions'], tableSelection: ['root','summary','actions'],
    chatMessage: ['root','header','body','actions'], chatToolCalls: ['root','call'], chatComposer: ['root','input','send'],
    dataTable: ['root', 'row', 'headerCell', 'cell', 'sortButton'],
    list: ['root','item','action','link'],
    tableActions: ['root', 'inlineAction', 'overflowTrigger'],
    menu: ['trigger', 'popup', 'item', 'separator', 'heading', 'icon','label','description','shortcut','indicator'],
    dialog: overlayParts, sheet: overlayParts,
    tabs: ['root', 'list', 'tab', 'panel'],
    button: ['root'], toolbar: ['root', 'group'], field: ['root', 'header', 'actions', 'label', 'control', 'help', 'status'],
    item: ['root', 'content', 'leading', 'body', 'title', 'description', 'metadata', 'actions'],
    metadataList: ['root', 'entry', 'label', 'value'],
    contentWorkspace: ['root', 'panes', 'main', 'inspector'], codeBlock: ['root', 'code','line','token','actions'],
    tokenizer: ['root', 'input', 'token', 'remove', 'popup', 'option', 'feedback', 'footer'],
    input: ['control'], inputGroup: ['root', 'addon', 'action'], select: ['control','value','icon','popup','list','item','itemText','itemIndicator','group','groupLabel','separator','arrow','scrollUpArrow','scrollDownArrow'], textarea: ['control'],
} as const;
/** Public component names and parts accepted by the theme compiler. */
export type ThemeComponent = keyof typeof componentParts;
export type Part<C extends ThemeComponent> = (typeof componentParts)[C][number];
// Compound parts can share a DOM node with Button or another public component.
// 常规复合部件从组件名生成属性，仅保留历史缩写；普通组件不携带整份主题注册表。
const directComponents = ['button','toolbar','field','item','metadataList','contentWorkspace','codeBlock','tokenizer','input','inputGroup','select','textarea'] as const;
export type CompoundComponent=Exclude<ThemeComponent,(typeof directComponents)[number]>;
const compoundAttributes = {
    table:'data-xui-native-table-part',
    loadingState:'data-xui-loading-part',
    emptyState:'data-xui-empty-part',
    errorState:'data-xui-error-part',
    dataRegion:'data-xui-region-part',
    selectableCard:'data-xui-card-choice-part',
    numberInput:'data-xui-number-part',
    dateRange:'data-xui-range-part',
    treeList:'data-xui-tree-part',
    resizable:'data-xui-resize-part',
    filterBuilder:'data-xui-filter-part',
    tableSelection:'data-xui-selection-part',
    chatMessage:'data-xui-message-part',
    chatToolCalls:'data-xui-tool-calls-part',
    chatComposer:'data-xui-composer-part',
    dataTable:'data-xui-table-part',
    tableActions:'data-xui-actions-part',
} as const;
function compoundAttribute(component:CompoundComponent){
    return compoundAttributes[component as keyof typeof compoundAttributes]??`data-xui-${component.replace(/[A-Z]/g,letter=>'-'+letter.toLowerCase())}-part`;
}
export function compoundPart<C extends CompoundComponent>(component: C, part: Part<C>) {
    return { [compoundAttribute(component)]: part };
}
const sizedComponents = ['chart','richText','codeEditor','emojiPicker','comments','schedule','logStream','divider','timeline','comment','expandableText','fileCard','swipeActions','snapPaging','mobileNav','affix','backToTop','infiniteScroll','virtualList','sortableList','masonry','tour','imageCompare','imageCropper','signaturePad','audioPlayer','videoPlayer','aspectRatio','overlay','thumbnail','lightbox','formRepeater','keyValueEditor','jsonEditor','diffViewer','qrCode','barcode','kanban','notificationCenter','markdown','blockquote','citation','indicator','timestamp','timer','countdown','combobox','groupedCombobox','commandPicker','complexSelector','accordion','toggleGroup','avatar','avatarGroup','card','cardGroup','scrollArea','toast','disclosure','breadcrumbs','outline','topNav','popover','tooltip','hoverCard','infoTip','cascader','transfer','colorPicker','rating','otpInput','editableText','mentionsInput','tagInput','durationInput','treeMultiSelect','dateTimePicker','button', 'toolbar', 'field', 'tokenizer', 'input', 'inputGroup', 'select', 'textarea','calendar','dateRange','checkbox','radio','switch','selectableCard','checkboxGroup','radioGroup','slider','numberInput','surface','alert','badge','statusDot','skeleton','spinner','progress','loadingState','emptyState','errorState','dataRegion','result','stepper','pagination'] as const;
// 纯元数据初始化：未使用主题编译器时，普通控件无需保留整个部件注册表。
const selectedParts = /* @__PURE__ */ (()=>({table:['row'],nav:['item'],select:['item'],combobox:['item'],groupedCombobox:['item'],commandPicker:['item'],calendar:['day'],treeList:['item','row','toggle','label'],list:['item'],item: componentParts.item, dataTable: ['row', 'cell'], tabs: ['tab']} as const))();
const expandedParts={chart:['dataToggle'],table:['row','expandButton'],swipeActions:['root','trigger'],expandableText:['toggle'],searchToolbar:['trigger','advanced'],accordion:['item','trigger','panel'],toast:['viewport','root'],select:['control'],combobox:['trigger'],groupedCombobox:['groupTrigger'],disclosure:['root','trigger','label','indicator','content'],topNav:['trigger'],treeList:['item','row','toggle'],list:['item'],dataTable:['row']} as const;
const checkedParts= /* @__PURE__ */ (()=>({toggleGroup:['item'],menu:['item'],checkbox:choiceParts,radio:choiceParts,switch:choiceParts,selectableCard:choiceParts} as const))();
const currentParts={carousel:['indicator','slide'],mobileNav:['item'],stepper:['item','indicator','content','label','description','status','action'],pagination:['page'],outline:['item','link'],breadcrumbs:['current'],otpInput:['slot']} as const;
type CurrentState<C,P>=C extends keyof typeof currentParts?P extends (typeof currentParts)[C][number]?'current':never:never;
type IndeterminateState<C>=C extends 'progress'?'indeterminate':never;
const toneValues={menu:['default','danger'],alert:['info','success','warning','error'],badge:['neutral','info','success','warning','error'],statusDot:['neutral','info','success','warning','error'],result:['neutral','success','warning','error']} as const;
type MixedState<C>=C extends 'checkbox'?'mixed':never;
type ExpansionState<C,P>=C extends keyof typeof expandedParts?P extends (typeof expandedParts)[C][number]?'expanded':never:never;
type CheckedState<C,P>=C extends keyof typeof checkedParts?P extends (typeof checkedParts)[C][number]?'checked':never:never;
type CalendarDayState<C,P>=C extends 'calendar'?P extends 'day'?'endpoint'|'outside':never:never;
const activeParts={chart:['series','point','bar','slice','legendItem'],treeList:['row'],select:['item'],combobox:['item'],groupedCombobox:['item'],commandPicker:['item']} as const;
type ActiveState<C,P>=C extends keyof typeof activeParts?P extends (typeof activeParts)[C][number]?'active':never:never;
type SelectionState<C, P> = C extends keyof typeof selectedParts
    ? P extends (typeof selectedParts)[C][number] ? 'selected' : never : never;
type ThemeRule<C extends ThemeComponent, P extends Part<C>> = {
    component: C;
    part: P;
    variant?: C extends 'button' ? 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'link' | 'text' : C extends 'badge'?'plain'|'soft':never;
    tone?: C extends 'menu' ? P extends 'item' ? 'default' | 'danger' : never : C extends keyof typeof toneValues?(typeof toneValues)[C][number]:never;
    status?: C extends 'stepper'?P extends 'root'?never:'pending'|'complete'|'error':never;
    size?: C extends (typeof sizedComponents)[number] ? ControlSize | 'xs' : never;
    state?: 'hover' | 'pressed' | 'focus-visible' | 'disabled' | 'readOnly' | 'invalid' | SelectionState<C, P> | ExpansionState<C,P> | CheckedState<C,P> | CalendarDayState<C,P> | ActiveState<C,P> | MixedState<C> | CurrentState<C,P> | IndeterminateState<C>;
    /** Environment conditions are combined, preserving rule order. */
    when?: {pointer?: 'coarse' | 'fine'; minWidth?: string; maxWidth?: string};
    style: ThemeStyle;
};
export type ComponentThemeRule = {
    [C in ThemeComponent]: { [P in Part<C>]: ThemeRule<C, P> }[Part<C>];
}[ThemeComponent];
const states = {
    hover: ':hover:not(:disabled,[aria-disabled="true"],[data-disabled])',
    pressed: ':is(:active,[data-pressed="true"]):not(:disabled,[aria-disabled="true"],[data-disabled])',
    'focus-visible': ':focus-visible',
    disabled: ':is(:disabled,[aria-disabled="true"],[data-disabled])',
    selected: '[data-selected="true"]',
    expanded:'[data-expanded="true"]',
    current:'[data-current="true"]',indeterminate:':indeterminate',checked:'[data-checked]',mixed:':indeterminate',
    endpoint:'[data-endpoint="true"]',outside:'[data-outside="true"]',active:'[data-active="true"]',
    readOnly: ':is([readonly],[aria-readonly="true"],[data-readonly="true"])',
    invalid: ':is([aria-invalid="true"],[data-invalid="true"])',
};
/** Compiles public component/part/state rules to CSS for a stylesheet or build output.
 * Rule order breaks ties. Values use CSS units, including numeric values supplied as strings.
 * No stylesheet is inserted or global theme changed by this function.
 */
export function compileComponentTheme(name: string, rules: readonly ComponentThemeRule[]): string {
    if (!/^[a-z][a-z0-9-]*$/.test(name))
        throw new TypeError('Invalid component theme name');
    const css = rules.map(rule => {
        const parts = componentParts[rule.component] as readonly string[] | undefined;
        if (!parts?.includes(rule.part))
            throw new TypeError('Unknown component theme part');
        if (rule.variant !== undefined && (rule.component==='button'?!['primary','secondary','outline','ghost','destructive','link','text'].includes(rule.variant):rule.component==='badge'?!['plain','soft'].includes(rule.variant):true))
            throw new TypeError('Unknown component theme variant');
        if (rule.size !== undefined && (!(sizedComponents as readonly string[]).includes(rule.component) || !['sm', 'default', 'lg', 'xs'].includes(rule.size)))
            throw new TypeError('Unknown component theme size');
        if(rule.tone!==undefined&&(!(toneValues[rule.component as keyof typeof toneValues] as readonly string[]|undefined)?.includes(rule.tone)||rule.component==='menu'&&rule.part!=='item'))
            throw new TypeError('Unknown component theme tone');
        if(rule.status!==undefined&&(rule.component!=='stepper'||(rule.part as string)==='root'||!['pending','complete','error'].includes(rule.status)))throw new TypeError('Unknown component theme status');
        const currentable=currentParts[rule.component as keyof typeof currentParts] as readonly string[]|undefined;
        const expandable=expandedParts[rule.component as keyof typeof expandedParts] as readonly string[]|undefined;
        const checkable=checkedParts[rule.component as keyof typeof checkedParts] as readonly string[]|undefined;
        const selectable = selectedParts[rule.component as keyof typeof selectedParts] as readonly string[] | undefined;
        if (rule.state !== undefined && (!Object.hasOwn(states, rule.state) || (rule.state === 'selected' && !selectable?.includes(rule.part)) || (rule.state==='expanded'&&!expandable?.includes(rule.part)) || (rule.state==='checked'&&!checkable?.includes(rule.part)) || ((rule.state==='endpoint'||rule.state==='outside')&&(rule.component!=='calendar'||rule.part!=='day')) || (rule.state==='active'&&!(activeParts[rule.component as keyof typeof activeParts] as readonly string[]|undefined)?.includes(rule.part)) || (rule.state==='mixed'&&rule.component!=='checkbox') || (rule.state==='current'&&!currentable?.includes(rule.part)) || (rule.state==='indeterminate'&&rule.component!=='progress')))
            throw new TypeError('Unknown component theme state');
        const attribute = (directComponents as readonly string[]).includes(rule.component)?undefined:compoundAttribute(rule.component as CompoundComponent);
        const target = attribute ? `[${attribute}="${rule.part}"]` : `[data-xui-component="${rule.component}"][data-xui-part="${rule.part}"]`;
        let selector = target
            + (rule.status?`[data-status="${rule.status}"]`:'')
            + (rule.tone ? `[data-tone="${rule.tone}"]` : '')
            + (rule.variant ? `[data-variant="${rule.variant}"]` : '')
            + (rule.size ? `:is([data-control-size="${rule.size}"],[data-size="${rule.size}"])` : '')
            + (rule.state === 'selected' && rule.component === 'tabs' ? '[aria-selected="true"]' : rule.state==='expanded'&&rule.component==='topNav'?':is([data-expanded="true"],[data-popup-open])':rule.state ? states[rule.state] : '');
        // 复合控件沿用 peer 的原生状态属性，不在 React 中镜像选中或展开状态。
        const peerChoices=['select','combobox','groupedCombobox','commandPicker'];
        const peerState=rule.state==='selected'&&peerChoices.includes(rule.component)?':is([data-selected],[aria-selected="true"])':rule.state==='active'&&peerChoices.includes(rule.component)?'[data-highlighted]':rule.state==='checked'&&rule.component==='toggleGroup'?'[data-pressed]':rule.state==='expanded'&&rule.component==='accordion'?(rule.part==='trigger'?'[data-panel-open]':'[data-open]'):rule.state==='expanded'&&rule.component==='toast'?'[data-expanded]':rule.state==='expanded'&&(rule.component==='select'||rule.component==='combobox')?'[aria-expanded="true"]':undefined;
        if(peerState)selector=target+(rule.size?`:is([data-control-size="${rule.size}"],[data-size="${rule.size}"])`:'')+peerState;
        // 原生选择状态涵盖非受控值、fieldset 禁用和 indeterminate，不维护第二套布尔状态。
        const nativeChoice=['checkbox','radio','switch','selectableCard'].includes(rule.component);
        if(nativeChoice&&rule.state&&['checked','mixed','disabled','readOnly','invalid','focus-visible'].includes(rule.state)){
            const nativeStates={checked:':checked',mixed:':indeterminate',disabled:':disabled',readOnly:'[readonly]',invalid:':is(:invalid,[aria-invalid="true"])','focus-visible':':focus-visible'};
            const nativeState=nativeStates[rule.state as keyof typeof nativeStates];
            const base=target+(rule.size?`[data-control-size="${rule.size}"]`:'');
            selector=rule.part==='control'?base+nativeState:rule.part==='root'?base+`:has(>input${nativeState})`:`[${attribute}="root"]:has(>input${nativeState}) ${base}`;
        }
        if(nativeChoice&&rule.part!=='control'&&(rule.state==='hover'||rule.state==='pressed')){
            selector=rule.part==='root'?selector+':not(:has(>input:disabled))':`[${attribute}="root"]:not(:has(>input:disabled)) ${selector}`;
        }
        const declarations = Object.entries(rule.style).filter(([, value]) => value !== undefined).map(([key, value]) => {
            const property = key.startsWith('--') ? key : key.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
            if (!/^(--)?[a-z][a-z0-9-]*$/.test(property) || /[{};<>]/.test(String(value)))
                throw new TypeError('Invalid component theme declaration');
            if (typeof value === 'number' && value !== 0 && !key.startsWith('--') && !['fontWeight', 'lineHeight', 'opacity', 'order', 'zIndex', 'flexGrow', 'flexShrink', 'zoom'].includes(key))
                throw new TypeError('Use a CSS unit for dimensional theme values');
            return `${property}:${value}`;
        });
        // A projected portal can be both scope root and part. An implicit scoped
        // selector only reaches descendants. :where keeps the original specificity.
        let result = `:where(:scope, :scope *)${selector}{${declarations.join(';')}}`;
        if (rule.when) {
            const conditions = [];
            for (const [key, value] of Object.entries(rule.when)) {
                if (key === 'pointer' && (value === 'coarse' || value === 'fine'))
                    conditions.push(`(pointer:${value})`);
                else if ((key === 'minWidth' || key === 'maxWidth') && /^\d+(?:\.\d+)?(?:px|rem|em)$/.test(value))
                    conditions.push(`(${key === 'minWidth' ? 'min' : 'max'}-width:${value})`);
                else
                    throw new TypeError('Unknown component theme condition');
            }
            if (conditions.length)
                result = `@media ${conditions.join(' and ')}{${result}}`;
        }
        return result;
    });
    return `@layer product-overrides{@scope ([data-xui-theme="${name}"]) to ([data-xui-theme]){${css.join('\n')}}}\n`;
}
