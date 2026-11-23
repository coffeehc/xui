# 5.0 基础组件与配置

本指南记录 5.0.0 的公开组件、配置和适用场景。基础组件通过公开参数、具名部件和主题配方控制外观与排列。[完整示例](../examples/foundations-v5-react/app.tsx)组合即时筛选、手动查询和 Sheet 编辑。

## 能力与入口

| 能力 | 公开入口 | 可配置内容 |
| --- | --- | --- |
| 局部尺寸 | layout 的 ControlSizeProvider | size 为 sm/default/lg，支持嵌套，实例显式尺寸优先 |
| 线性布局 | layout 的 Stack | direction、gap、align、justify、wrap、paddingInline、paddingBlock |
| 网格 | layout 的 Grid / Grid.Item | 固定正整数 columns 或 auto-fit 的 minItemWidth，gap/rowGap/columnGap、align，Item.span 为正整数或 full |
| 阅读工作区 | layout 的 ContentWorkspace | 主区与可选 inspector，容器自适应或固定排列、双栏比例、间距、填满父级 |
| 多行源码 | display 的 CodeBlock | 原文、长行折行或局部滚动、pre 和 code 各自的原生属性 |
| 工具分组 | layout 的 Toolbar / Toolbar.Group | orientation、gap、align、justify、wrap、controlSize，Group 另支持 grow |
| 表单排列 | forms 或 layout 的 FormLayout | orientation 为 vertical/horizontal，labelWidth、labelAlign 和 gap |
| 字段部件 | forms 的 Field.Root/Header/Actions/Label/Control/Help/Status | 单控件 ID、required、invalid、排列及公开部件 className/style |
| 即时筛选 | search-toolbar 的 SearchToolbar.filters | 筛选与 search/actions/advanced 共用响应式排列 |
| 主题作用域 | layout 的 ThemeScope | name 和 CSS 变量 style，由 React 作用域传给派生浮层 |
| 组件配方 | layout 的 compileComponentTheme | 组件、part、按钮 variant、size、交互状态、pointer 和视口宽度条件 |

Space 为 none/text/control/content/section，映射到已有 space-* 语义变量。无新参数的布局保留现有默认值。Grid.columns 是显式定列，minItemWidth 是随容器宽度自动排布的最小列宽，两者互斥。FormGrid 继续提供现有容器宽度响应的一到两列排列。

## 尺寸

尺寸按“实例显式参数 → 最近 ControlSizeProvider → 组件默认值”解析。Button 使用 size，其余输入和选择控件使用 controlSize。Button 的 xs 继续是显式按钮尺寸，原生 Input.size 仍表示字符宽度。

局部尺寸接入 Button/IconButton、Input、Textarea、NativeSelect、SimpleSelect、Checkbox/Radio/Switch、InputGroup、Select.Trigger、Combobox.Input 和 DateTimePicker。InputGroup 的内置动作与控件共享尺寸，DateTimePicker 的日历与时间选择子树接收该尺寸。Textarea 的尺寸控制内边距，行数与自动增高仍由原参数控制。

SearchToolbar 的动作区现在保留显式 Button.size。升级需复验原先依赖工具栏尺寸归一的动作。局部尺寸负责控件几何，InterfaceScale 负责整页文字放大。

## Field 部件

便利写法 Field 的 label/help/error/controlId/children 继续可用。部件写法用于定制字段排列，宿主提供 invalid 及状态文本。

~~~tsx
<Field.Root controlId="limit" invalid={Boolean(error)}>
  <Field.Label>概率上限</Field.Label>
  <Field.Control>
    <Input id="limit" value={draft} onChange={editDraft} controlSize="sm" />
  </Field.Control>
  <Field.Help>0–100%</Field.Help>
  <Field.Status tone="error">{error}</Field.Status>
</Field.Root>
~~~

Root 关联一个主控件，Fieldset 继续表达多选择控件的组。Label 关联 controlId，Help 和 Status 的实际内容关联 aria-describedby，空消息移除关联。Status 的 tone 支持 neutral/error/warning/success，invalid 是独立的宿主校验事实。动态组合的描述在挂载和卸载时更新，直接组合的部件在服务端输出时即可建立关联。

FormLayout 在自身容器较窄时把横排字段改为纵排，字段节点和输入持续存在。labelWidth 映射到公开 field-label-width 变量，gap 使用 Space。Field.Control 是排列单元，InputGroup 或实际控件负责绘制输入边框。

Input、Textarea、NativeSelect 和 SimpleSelect 的 controlProps 接收 className/style。SimpleSelect 的 controlProps 指向可见选择器，ref、name、change 和 form 继续连接原生 select。完整字段的占位与外观可通过 Field.Root 和具名部件配置。

## 组件配方

compileComponentTheme 返回 CSS 字符串，可由构建写入产品样式表。函数自身只编译规则。ThemeScope 的 name 对应编译名称，样式通过 CSS @scope 限定，嵌套的 ThemeScope 建立新的配方边界。

~~~tsx
const css = compileComponentTheme('research', [
  {
    component: 'button',
    part: 'root',
    variant: 'secondary',
    state: 'hover',
    style: { color: 'var(--action-primary)' },
  },
]);
~~~

| 组件 | 公开 part |
| --- | --- |
| chart | root、region、content、legend、legendItem、swatch、viewport、yAxis、axisMeasure、tick、plot、grid、series、line、area、point、bar、xAxis、category、inspection、placeholder、dataToggle、dataTable、slice、number |
| richText | root、editor、placeholder、toolbar、tool |
| codeEditor | root、viewport、status |
| emojiPicker | root、group、option |
| comments | root、comment、replies、actions、input、submit、feedback |
| schedule | root、toolbar、grid、day、date、events、event、empty |
| logStream | root、toolbar、viewport、entry、time、level、message、empty |
| table | root、container、caption、head、body、row、headerCell、cell、expandedRow、expandButton、sortButton |
| nav | root、item |
| carousel | root、controlsSlot、controls、previous、next、playback、indicators、indicator、viewport、slide、placeholder、status |
| icon | root |
| separator | root |
| tag | root、label、remove |
| image | root、content、placeholder |
| overflowText | root、content |
| typography | heading、text、link、code |
| linkedText | root |
| kbd | root、key |
| metricCard | root、content、header、label、marker、value |
| clickableCard | root、action、content |
| buttonGroup | root、button |
| copyable | root、value、copy、status |
| bottomSheet | backdrop、viewport、popup、handle、body、title、description、trigger、close |
| overflowList | root、item、overflow |
| searchToolbar | root、row、search、filters、actions、controls、trigger、advanced |
| highlight | mark |
| divider | root、label |
| timeline | root、item、indicator、content、title、time、body |
| comment | root、avatar、content、header、author、time、body、actions |
| expandableText | root、body、toggle |
| fileCard | root、name、size、progress、error、remove |
| swipeActions | root、content、trigger、actions、action |
| snapPaging | root、viewport、page、actions、previous、summary、next |
| mobileNav | root、item、icon、label |
| affix | root |
| backToTop | root |
| infiniteScroll | root、sentinel、status、load |
| virtualList | root、space、item |
| sortableList | root、list、item、content、actions、previous、next、status |
| masonry | root、item |
| tour | root、header、title、body、unavailable、footer、previous、summary、next、highlight |
| imageCompare | root、viewport、before、after、slider |
| imageCropper | root、stage、image、selection、fields、field、export、error |
| signaturePad | root、help、surface、canvas、stroke、cursor、actions、undo、clear |
| audioPlayer | root、caption、media、error、transcript |
| videoPlayer | root、caption、media、error、transcript |
| aspectRatio | root |
| overlay | root |
| thumbnail | root、image、open、remove |
| lightbox | root、header、title、body、image、footer、previous、summary、next |
| formRepeater | root、row、content、remove、add |
| keyValueEditor | root、fields、key、value |
| jsonEditor | root、field、input、actions、format、apply |
| diffViewer | root、summary、table、row、oldLine、newLine、change、line、noNewline |
| qrCode | root、image、caption |
| barcode | root、viewport、image、caption、value |
| kanban | root、column、heading、count、cards、card、move、status |
| notificationCenter | trigger、root、header、title、markAll、feedback、list、item、itemHeader、itemTitle、badge、description、time、markRead |
| markdown | root |
| blockquote | root、quote、attribution |
| citation | root、link |
| indicator | root |
| timestamp | root |
| timer | root |
| countdown | root |
| combobox | input、trigger、clear、inputGroup、popup、list、item、itemIndicator、group、groupLabel、empty、chips、chip、chipRemove、arrow |
| groupedCombobox | root、input、controls、groupTrigger、groupLabel、list、group、item、feedback、pages |
| commandPicker | root、input、empty、list、group、item、indicator、selected、token |
| complexSelector | root、trigger、value、popup、title、body |
| accordion | root、item、header、trigger、panel |
| toggleGroup | root、item |
| avatar | root、image、fallback |
| avatarGroup | root、member、overflowTrigger、popup、list、memberName |
| card | root、header、heading、icon、title、trailing、badge、actions、content、description、body、footer、meta、footerActions |
| cardGroup | root、tools、body、items、item、placeholder、footer |
| scrollArea | root、viewport、content |
| toast | viewport、root、icon、content、title、description、actions、action、close、positioner、arrow |
| disclosure | root、trigger、label、indicator、content |
| breadcrumbs | root、list、item、link、current、separator、label、icon、overflowTrigger |
| outline | root、list、item、link |
| topNav | root、list、item、trigger、content、columns、column、heading、links、link、popup、viewport |
| popover | trigger、popup、title、description、arrow |
| tooltip | trigger、popup、arrow |
| hoverCard | trigger、popup、arrow |
| infoTip | trigger、content、icon |
| cascader | root、levels、select |
| transfer | root、columns、panel、heading、search、options、option、actions、add、remove、empty |
| colorPicker | root、controls、input、value、swatch |
| rating | root、item、control、icon |
| otpInput | root、input、slots、slot |
| editableText | root、editor、input、trigger、save、cancel |
| mentionsInput | root、input、suggestions、option |
| tagInput | root、tags、tag、input、add |
| durationInput | root、fields、unit、label、input |
| treeMultiSelect | root、trigger、value、popup、tree、item、option、done |
| dateTimePicker | root、fields、input、trigger、clear、error、popup、title、calendar、time、actions、apply、cancel |
| button | root |
| toolbar | root、group |
| field | root、header、actions、label、control、help、status |
| input、textarea | control |
| select | control、value、icon、popup、list、item、itemText、itemIndicator、group、groupLabel、separator、arrow、scrollUpArrow、scrollDownArrow |
| inputGroup | root、addon、action |
| item | root、content、leading、body、title、description、metadata、actions |
| metadataList | root、entry、label、value |
| tokenizer | root、input、token、remove、popup、option、feedback、footer |
| contentWorkspace | root、panes、main、inspector |
| codeBlock | root、code、line、token、actions |
| filterBuilder | root、condition、actions |
| tableSelection | root、summary、actions |
| chatMessage | root、header、body、actions |
| chatToolCalls | root、call |
| chatComposer | root、input、send |
| dataTable | root、headerCell、row、cell、sortButton |
| list | root、item、action、link |
| tableActions | root、inlineAction、overflowTrigger |
| menu | trigger、popup、item、separator、heading、icon、label、description、shortcut、indicator |
| dialog、sheet | popup、backdrop、header、title、description、body、footer、closeButton |
| tabs | root、list、tab、panel |
| calendar | root、header、month、previousButton、nextButton、grid、weekday、day、clearButton |
| dateRange | root、fields、error、actions、calendarTrigger、clearButton |
| treeList | root、item、row、toggle、label、group |
| upload | root、label、picker、selectButton、hint、list、file、info、filename、metadata、status、progress、fileActions、feedback、result、actions、uploadButton |
| resizable | root、firstPane、handle、secondPane |
| checkbox、radio、switch、selectableCard | root、control、body、label、description |
| checkboxGroup | root、options、unknown、selectAll |
| radioGroup | root、options、unknown |
| slider | root、label、value、control、track、indicator、thumb |
| numberInput | root、input、decrement、increment、error |
| surface、badge、statusDot、skeleton、spinner、progress | root |
| alert | root、icon、content、heading、body、actions |
| loadingState | root、icon、label |
| emptyState | root、icon、title、description、actions |
| errorState | root、icon、title、description、actions、retryButton |
| dataRegion | root、feedback |
| result | root、icon、title、description、actions |
| stepper | root、item、indicator、content、label、description、status、action |
| pagination | root、previous、next、first、last、pages、page、ellipsis、summary、jump、jumpLabel、jumpInput、jumpButton、error |

### 记录页主题

把 DataTable、TableActions 和详情组件放进同一个 ThemeScope。使用 MenuLayout 时，作用域包住整个记录页，页面级 Sheet 和确认 Dialog 与 MenuLayout 并列，使它们各自拥有顶层遮罩。表格的 `rowState(row).selected` 同时供 row、cell 配方和 `cell(row, context)` 使用。主列包含 Item 时，把 `context.selected` 传给 Item.selected，即可单独配置编号等次要文字。

~~~tsx
const css = compileComponentTheme('records', [
  {component:'item', part:'description', state:'selected', style:{color:'var(--interaction-selected-foreground)'}},
  {component:'tableActions', part:'overflowTrigger', style:{textDecorationLine:'underline'}},
  {component:'menu', part:'item', tone:'danger', style:{fontWeight:'var(--font-weight-heading)'}},
  {component:'sheet', part:'title', style:{color:'var(--action-primary)'}},
  {component:'tabs', part:'tab', state:'selected', style:{backgroundColor:'var(--interaction-selected)'}},
]);
~~~

inlineAction 作用于配置生成的行内按钮，overflowTrigger 作用于更多按钮，两者也可匹配 Button 配方。收入更多菜单的动作匹配 menu.item，Menu.Item 的 tone 可选 default 或 danger。selected 可用于 Item 的各部件、dataTable.row/cell、list.item、tabs.tab、calendar.day 及 treeList 的 item/row/toggle/label。标签页取实际选中值，键盘移焦时仍遵循当前激活方式。Dialog 和 Sheet 可分别配置，弹窗、遮罩与弹窗里的标签页沿用声明位置的 ThemeScope。

在[消息记录页](../examples/query-page-react/app.tsx)输入 Agent ID 并提交，标记一行后从更多菜单打开详情、切换标签、按 Escape 返回，再移除标记。同一路径加 `?theme=default` 可比较组件默认外观。

例如 `{component: 'field', part: 'label', size: 'sm', state: 'invalid', style: {color: 'var(--status-error-foreground)'}}` 命中当前尺寸下无效字段的标签。Toolbar、Field 和 InputGroup 的部件从最近的尺寸作用域取值。`{component: 'item', part: 'description', state: 'selected', style: {fontWeight: 'var(--font-weight-heading)'}}` 仅命中宿主标为 `selected` 的条目说明。宿主的选择控件负责键盘和辅助技术语义。

通用状态支持 hover、pressed、focus-visible、disabled、readOnly、invalid；selected/expanded/checked 和日历、树的专属状态按各部件的公开注册范围匹配。变体与尺寸可以和状态共同匹配，规则按提供的顺序编译，同等优先级由后项覆盖。hover 和 pressed 排除已禁用控件。环境 when 支持 pointer 为 coarse/fine，以及带 px/rem/em 单位的 minWidth/maxWidth。明暗外观通过语义变量取值，视口条件和容器布局分别按自己的作用域生效。

声明属性使用 React CSS 属性名或 CSS 变量名，尺寸数值使用带单位字符串。编译器校验组件、part、变体、尺寸、状态、环境条件及 CSS 声明边界。CSS 层顺序为 design-defaults、xui-components、product-overrides、design-accessibility，使产品配方可以覆盖默认组件外观。

ThemeScope 的 CSS 变量经 React 传到 Select、Combobox、Menu、Tooltip、Popover、Dialog 和 Sheet 的派生浮层。闭合浮层、键盘、ref 和受控值仍由原组件负责，纯样式更新沿用当前节点。

## 场景与验收

| 场景 | 示例接线 | 可观察结果 |
| --- | --- | --- |
| 即时筛选栏 | SearchToolbar.search/filters/actions、Toolbar.Group、局部尺寸 | 搜索和选择直接更新已生效值，宽屏同排，窄屏换行，显式大按钮可与小筛选并存 |
| 手动查询栏 | QueryForm、QueryField、Input | 修改草稿零读取，Enter 或提交按钮应用条件并读取一次，尺寸和布局变化保持草稿 |
| Sheet 编辑表单 | Sheet、FormLayout、Field 部件、SimpleSelect | 浮层继承主题和尺寸，帮助与错误关联，失败保留草稿，内部选择器可用，关闭回到原按钮 |

实现验证见 [VALIDATION](VALIDATION.md)。本批证据为 xUI 公共产物和库内合成示例，产品接入与真实后端独立验收。

## 记录展示

5.0.0 提供以下 React 组件，均从 `@coffeehc/xui-react/display` 或根入口导入。完整的[手动查询列表示例](../examples/query-page-react/app.tsx)展示了同一条消息在紧凑主列与宽松详情中的两种组合。

~~~tsx
<Item title={<Button variant="link" onClick={openRecord}>{record.title}</Button>}
  description={<Typography.Code value={record.id}/>} align="start" gap="text"/>

<MetadataList gap="content" labelWidth="10rem">
  <MetadataList.Entry label="标识"><Typography.Code value={record.id}/></MetadataList.Entry>
  <MetadataList.Entry label="状态">{statusBadge}</MetadataList.Entry>
</MetadataList>
~~~

| 组件 | 公开参数 | 主题 component / part |
| --- | --- | --- |
| Item | title、leading、description、metadata、actions；gap 使用 Space，align 为 start/center/end，wrap 默认为 true | item 的 root、content、leading、body、title、description、metadata、actions |
| MetadataList | orientation 默认为 horizontal，可选 vertical；labelWidth 接受 CSS 长度或百分比，横排最多占一半；gap 调整条目间距 | metadataList 的 root |
| MetadataList.Entry | label 是名称，children 是值，支持链接、Badge、代码和带操作的内容 | metadataList 的 entry、label、value |

Item 默认随可用宽度换行。条目容器保持普通 div，集合可用原生 ul/li，表格直接放在单元格中。可聚焦入口放在标题或 actions。MetadataList 使用 dl，每个 Entry 分组对应的 dt 和 dd，保留值 0 和空文本。列表自身净宽不超过 24rem 时自然堆叠，纵排模式在宽屏仍上下排列。尺寸变化由 CSS 处理，焦点和子组件状态随原节点保留。

## 行操作与溢出菜单

已加载 `@coffeehc/xui-theme/style.css` 的页面可直接使用。按需加载样式的页面在现有基础样式上引入 `button.css`、`table.css` 和 `floating.css`，分别供行内按钮、操作区和菜单使用。

React 的 `@coffeehc/xui-react/table` 和根入口导出 TableActions、TableAction、TableActionPlacement、TableActionOverflow、TableActionsProps。已有 children 继续行内排列。传入 items 和 overflow 后，按行操作区自己的净宽决定位置。inline 始终行内，menu 始终在菜单中。默认 threshold 策略在净宽小于 collapseBelow 时将 auto 整组收入菜单。省略 placement 默认为 inline。各位置保留宿主传入的顺序；菜单为空时隐藏入口。collapseBelow 接受 CSS 长度或语义变量，默认使用 layout-field-min。缩窄时仍容纳不了的常驻操作沿用自然换行。

~~~tsx
<TableActions overflow={{label: '更多', ariaLabel: `更多操作 ${row.name}`, collapseBelow: '12rem'}}
  items={[
    {id:'view', label:'查看', onAction: returnFocus => openDetail(row, returnFocus)},
    {id:'edit', label:'编辑', placement:'auto', disabled:!canEdit, onAction: edit},
    {id:'archive', label:'归档', placement:'menu', tone:'danger', onAction: confirmArchive},
  ]}/>
~~~

每个 id 在同组内唯一。onAction 的参数是回焦函数，关闭详情或确认框时调用它可获得该行当前的按钮或“更多”入口；行已卸载时由页面选择后备焦点。宿主提供 label、ariaLabel、disabled、权限和确认行为。ApiKeyManager 可通过 rowActionOverflow(record) 为 edit、revoke、delete 配置 placements、入口文案和断点；页面中仍由原 Controller 执行授权判断与确认。[API Key 示例](../examples/api-key-react/app.tsx)可带 `?row-actions` 打开此配置。

## 可搜索的多值筛选

`@coffeehc/xui-react/tokenizer` 和根入口导出 Tokenizer、TokenizerOption 和 TokenizerProps。一个字段对应一组已选 ID，各选项有稳定的 value、显示名称 label 和可选 disabled。名称可以重复，翻译或搜索候选不会替换已选 ID。候选暂缺时保留原 ID 并用它显示标签。宿主通过 value 和 onValueChange 控制选择，搜索词只过滤候选。

~~~tsx
<QueryField label="来源" width="standard">
  <Tokenizer label="来源" name="sources" placeholder="全部" emptyLabel="没有匹配的来源"
    options={sources.map(source => ({value: source.id, label: source.name}))}
    value={draft.sources} onValueChange={sources => setDraft({...draft, sources})}
    removeLabel={name => `移除 ${name}`}/>
</QueryField>
~~~

- 输入文本过滤候选，方向键和 Enter 选择，选定后可以继续选下一项，Escape 关闭菜单。输入为空时可用方向键进入标签，Delete 移除；点击移除后回到同一输入框。已打开菜单中按 Enter 不提交外层表单。
- readOnly 允许阅读和随表单提交已有值，disabled 禁用字段并排除其表单值。name 在 FormData 中按已选顺序重复，每项传一个 ID。字段校验、草稿重置和何时读取列表均由宿主负责。
- 通过 filterOption 自定义搜索，renderOption 和 renderToken 自定义内容。同名选项可用 ariaLabel 提供区分信息，removeLabel 可同时读取显示名称和 ID。公开的 tokenizer 主题部件是 root、input、token、remove、popup 和 option。支持 controlSize 和 ControlSizeProvider，浮层继承 ThemeScope。按需样式使用已有的基础、按钮、表单、反馈和浮层样式；加载 style.css 的页面可直接使用。
- [结构化日志示例](../examples/log-react/app.tsx)加 `?token-filters` 后，等级、来源、类别使用 Tokenizer。已有 QueryForm 将这些值写入同一份草稿，点击应用时通过原控制器一起提交。StructuredLogExplorer.tokenFilters.fields 可按字段启用；重置草稿时恢复上次已提交的值。

一个输入配合多个可移除标签、以 ID 区分同名选项是本次借鉴的设计。参考 [Astryx Tokenizer 规范](https://github.com/meta/astryx/blob/3ef7c410f206db889bcccb3badbad13eff6c0eca/docs/specs/components/Tokenizer/Tokenizer.spec.md)。

## 富内容工作区

当读者需要对照正文和元数据时，用 `ContentWorkspace` 的 children 放正文，`inspector` 放附属信息。默认宽处按 2∶1 并排，容器宽度 ≤40rem 时按阅读顺序上下排列。设置 `layout="columns"` 或 `layout="stack"` 可固定排列，`proportion="balanced"` 切换等宽，`gap` 使用公共间距。省略 inspector 或传入空片段时正文占满一行。

~~~tsx
import { ContentWorkspace } from '@coffeehc/xui-react/layout';
import { CodeBlock, MetadataList } from '@coffeehc/xui-react/display';

<ContentWorkspace inspector={
  <MetadataList><MetadataList.Entry label="请求 ID">{record.id}</MetadataList.Entry></MetadataList>
}>
  <CodeBlock value={record.stack} wrap={false} aria-label="调用堆栈" />
</ContentWorkspace>
~~~

`CodeBlock.value` 接收原始字符串，默认在长行内换行。`wrap={false}` 保留列对齐，由代码块横向滚动并支持键盘聚焦。原生 pre 属性作用于外层，`codeProps` 作用于 code；原有 `Typography.Code block` 的 ref、事件和样式继续指向 code。主题可配置 `contentWorkspace` 的 root、panes、main、inspector，以及 `codeBlock` 的 root、code。

对于对话记录与编辑框，给工作区的有界父级指定高度，并使用 `fill`。工作区分配剩余空间，每个需要独立滚动的区域由宿主放置有名称的 ScrollArea；需要固定在底部的编辑框放在该 ScrollArea 外。[工作区示例](../examples/workspace-react/app.tsx)

[结构化日志示例](../examples/log-react/app.tsx)使用 `?workspace` 启用 `StructuredLogExplorer.detailLayout="workspace"`。在记录详情内用方向键切换正文与堆栈，同一条详情供两个标签页和元数据使用。过期记录展示留存提示与元数据。关闭后回到打开详情的行按钮。

[会话示例](../examples/workspace-react/app.tsx)使用 `?tools` 展示合成工具调用。单次调用在当前回合内直接显示，多次调用复用 Disclosure 折叠，摘要按实际状态计数。未提供结果的调用显示为未知。输入框与历史分别由宿主管理。

设计参考取自 Astryx 的逻辑布局和源码展示约定。[LayoutPanel](https://github.com/meta/astryx/blob/3ef7c410f206db889bcccb3badbad13eff6c0eca/docs/specs/components/Layout/LayoutPanel.spec.md) · [CodeBlock](https://github.com/meta/astryx/blob/3ef7c410f206db889bcccb3badbad13eff6c0eca/docs/specs/components/CodeBlock/CodeBlock.spec.md)

## 按内容收纳操作

给 TableActions 传入 `overflow={{label:'更多', strategy:'fit'}}` 后，组件会测量当前按钮、常驻子项、间距和更多入口的宽度，依次保留能容纳的 auto 动作。inline 始终留在行内，menu 始终进入菜单。打开菜单期间固定当前排列；关闭后按最新宽度找到原动作或更多按钮。默认策略 threshold 继续遵循 collapseBelow。[记录页](../examples/query-page-react/app.tsx)加 `?fit-actions` 即可体验。

## 组合查询条件

从 `@coffeehc/xui-react/search-toolbar` 导入 FilterBuilder。fields 用稳定 ID 声明 choices 或 range 字段，value 是宿主草稿中的 FilterCondition 数组。同一字段只有一条条件，不同字段按 AND 组合。choices 用 in/notIn 和 ID 数组，range 用 between 和 from/to，可只给一个边界。日期使用 YYYY-MM-DD，本地日期时间精确到分钟，按输入的日历值比较。提交前用 invalidFilterField 找出需修正的字段，再由宿主映射查询参数。编辑、移除、折叠和更换候选不会发起请求。

Tokenizer 的 presentation 可选 popup、bottom 或 responsive。responsive 在视口宽度至 40rem 时使用底部候选面板；已打开时保持本次呈现方式。底部模式从触发按钮进入搜索输入，完成或 Escape 返回入口，ref 指向打开后的输入框。按需加载样式时由 floating.css 提供底部面板布局。选中值仍由原表单提交。[组合筛选示例](../examples/query-page-react/app.tsx)使用 `?conditions`，加上 `&fit-actions` 可在同一个结果页验证行操作、详情标签与回焦。

## 大集合与批量选择

从 `@coffeehc/xui-react/data-table` 导入 VirtualTable 和 TableSelectionToolbar。VirtualTable 对已加载 rows 同时按行和列开窗，列提供像素 width、表头和 cell，rows 提供稳定 rowKey。height 限定视口，rowHeight 是含内边距的固定行高，overscan 是两端多保留的行列数。需要自适应长文本、分页、固定列或拖动列宽的列表使用 DataTable。完整 style.css 包含虚拟表格样式；按需加载时在 table.css 或 critical.css 后引入 `@coffeehc/xui-theme/virtual-table.css`。VirtualTable 保留正在聚焦的行和列，辅助技术能读取全表数量和实际行列索引。

TableSelectionToolbar 接受 count、summary 与调用方授权的操作节点。count 来自宿主的选中 ID 集合，滚动后仍包含屏外已选记录；零项时工具栏收起。宿主负责应用操作、清理选择和回焦。该工具栏也可用于分页表格。[采样记录示例](../examples/data-table-react/virtual-records.tsx)入口为 `/data-table-react/?virtual`。

## 公共会话组件与代码

从 `@coffeehc/xui-react/chat` 导入 ChatMessage、ChatToolCalls 和 ChatComposer。消息可带作者、元数据和动作。工具调用按稳定 ID 显示，缺失状态计入 unknown；单条直接展示，多条可折叠，statusLabels 和 summary 可本地化。ChatComposer 的 value 和 onValueChange 连接宿主草稿，onSend 接收原文。默认由按钮发送，submitOnEnter 开启后 Shift+Enter 换行，输入法组字期间回车交给输入法。

CodeBlock 支持一基行号 highlightLines、JSON 词法着色和可选复制。其他语言可通过 tokenizeLine 返回每行原文中的 UTF-16 区间及 kind，组件负责安全渲染和原文复制。copy 可传翻译文案和剪贴板 writer，失败或成功都由实际写入结果决定。[会话与代码示例](../examples/workspace-react/app.tsx)使用 `?tools&code`。

## 步骤、选项卡片与滑块

- **步骤条**。从 `@coffeehc/xui-react/navigation` 导入 Stepper，用稳定的 `steps[].id` 和 `current` 标出所在步骤。每项保留有序列表语义，当前项有 `aria-current="step"`。尚未开始或已经结束时可传 null。页面负责前进、返回、校验和切换后的焦点。
- **卡片式选择**。从 `@coffeehc/xui-react/forms` 导入 SelectableCard。type 选 radio 或 checkbox。label 为控件名称，description 单独关联为说明，整张卡片都可点选。原生 input 接收 name、value、ref、disabled、checked 或 defaultChecked；同组单选卡片共用 name。用 Fieldset 和 legend 标出组名。卡片内放说明文字，其他按钮放到卡片外。
- **数值与区间滑块**。从 `@coffeehc/xui-react/slider` 导入 Slider。Root 接收数值或有序数值数组、min、max、step 和 onValueChange。用单个 Thumb 表示一个数值，区间用两个 Thumb，分别给出 index 和可访问名称。Label 提供公共名称，Value 显示当前值。Control 内放带 Indicator 的 Track 和对应 Thumb。可用 minStepsBetweenValues 和 thumbCollisionBehavior 限制端点。多个端点共用表单字段名，可通过 FormData.getAll 读取。

完整 style.css 已含这三项样式。按需加载时在原有基础和表单样式后引入 `@coffeehc/xui-theme/form-workflow.css`。在[通知规则示例](../examples/foundations-v5-react/notification-rule.tsx)打开 `/foundations-v5-react/?rule`，选择渠道、调整允许接收的起止时刻，再核对规则。来回切换步骤保留同一份草稿。

## 设计参考

Astryx 的启发包括参数化布局、局部尺寸、可独立使用的字段部件和按组件状态配置样式。本批以这些公共能力承接后续组件。参考固定到 Astryx 提交 3ef7c410f206db889bcccb3badbad13eff6c0eca，具体见 [Stack](https://github.com/meta/astryx/blob/3ef7c410f206db889bcccb3badbad13eff6c0eca/packages/core/src/Stack/Stack.tsx)、[Toolbar](https://github.com/meta/astryx/blob/3ef7c410f206db889bcccb3badbad13eff6c0eca/packages/core/src/Toolbar/Toolbar.tsx)、[字段部件](https://github.com/meta/astryx/blob/3ef7c410f206db889bcccb3badbad13eff6c0eca/packages/core/src/Field/fieldParts.ts) 和[主题契约](https://github.com/meta/astryx/blob/3ef7c410f206db889bcccb3badbad13eff6c0eca/packages/core/src/theme/defineTheme.ts)。

资源目录、报表工作台的两批基础组件及任务入口见 [Astryx 基础组件对照](ASTRYX_FOUNDATIONS.md)。

## 表单与选择器配置深度

同一[记录工作台](../examples/foundations-v5-react/form-workbench.tsx)在 `?forms` 组合紧凑查询、详情编辑和高级配置。值、已应用条件、候选请求与保存结果均由宿主持有；编辑失败保留草稿，取消不写入，保存后回到原行。演示请求在内存中执行，首次候选读取及保存有可重试失败。

| 能力 | 公开配置 | 行为与边界 |
| --- | --- | --- |
| 字段布局 | FormLayout、Field、Field.Root 的 orientation / labelWidth / labelAlign | 字段局部覆盖、嵌套继承、容器收窄自动纵排；controlSize 继续复用 ControlSizeProvider。 |
| 标签操作 | Field.labelActions、Field.Header、Field.Actions | 原生 label 与动作是兄弟节点，尺寸及 invalid 状态参与公共主题；默认 Field DOM 保持。 |
| 富内容枚举 | SimpleSelect.renderValue / renderOption | 回调使用 value、label、disabled、hidden、group；原生 option 继续定义真实值、分组与可访问名称。 |
| 只读枚举 | SimpleSelect.readOnly | 禁止展开与更改，保留具名表单值；原有 aria-readonly 浏览行为兼容，disabled 不提交。 |
| 异步候选 | Tokenizer.searchValue / onSearchValueChange / open / onOpenChange | 独立受控或沿用组件局部状态；请求与候选归宿主，拒绝变更时保留宿主事实。 |
| 候选反馈 | Tokenizer.loading / loadingLabel / feedback / footer | 保留已选身份，等待和失败时不显示假空结果；filterOption=null 采用宿主已过滤结果。 |
| 动态行 | FormRepeater.readOnly / addLabel / removeLabel | renderItem 第三个参数给当前 disabled/readOnly，宿主传给行内控件；removeLabel 定义具名删除入口。 |
| 键值参数 | KeyValueEditor.readOnly / min / max / labels | labels 定义键、值、新增及删除入口、空键和重复键文案；完整有序行数组仍参与 FormData，只读时仍阻止空键或重复键提交。 |
| JSON 编辑 | JsonEditor.readOnly / rows / indent / formatLabel / applyLabel / fieldProps | rows 为正整数，indent 为 0 至 10 整数；fieldProps 复用字段布局与帮助，不能覆盖组件自身校验事实，只读格式错误仍阻止提交。 |

公开主题的 field 增加 header/actions 部件，tokenizer 增加 feedback/footer 部件。[核心边界](../tests/browser/form-configuration.spec.mjs) · [工作台流程](../tests/browser/form-workbench.spec.mjs) · [类型与静态语义](../tests/form-configuration.test.mjs)

候选反馈中的交互动作由宿主接线。重试会移除当前错误按钮时，先用 Tokenizer.ref 回焦搜索输入，再更新 Resource 状态，保持后续键盘搜索连续；组件不推断反馈槽中的操作含义。

## 表格、列表与菜单配置深度

[记录配置工作台](../examples/foundations-v5-react/form-workbench.tsx)继续在 `?forms` 使用同一组记录验证查询、分页选择、批量操作及详情编辑。[集合组合](../examples/foundations-v5-react/record-collection.tsx)拥有列偏好、排序、分页和显式选择集合；记录变更仍由页面的单一数据 owner 确认。演示中的首次刷新失败和批量部分失败均为内存 mock。刷新按已应用查询 key 隔离，查询范围变化取消旧刷新并清除旧反馈；读取计数包含显式查询、刷新和重试尝试。

| 能力 | 公开配置 | 行为与边界 |
| --- | --- | --- |
| 列呈现 | DataTableColumn.align / headerAlign / overflow | 对齐使用 start/center/end，兼容 RTL。overflow 为 wrap/nowrap/ellipsis；截断保留可访问树中的全文，宿主提供查看详情入口。已有 width、sticky、resize 继续组合。 |
| 列偏好 | DataTable.columnOrder / columnVisibility | 未列出的列接在原顺序后，false 隐藏列，未知旧偏好忽略，重复顺序及全部隐藏拒绝。列宽按稳定 ID 保留，组件不写本地存储。 |
| 受控排序 | DataTable.sorting、DataTableColumn.sortable / sortLabel | value 为 null 或 {columnId,direction}，direction 为 ascending/descending；按钮按升序、降序、清除提出 onValueChange，组件不重排 rows，也不隐式读取。非文本表头用 sortLabel 或 sorting.label 提供名称。 |
| 显式选择 | DataTable.selection | value 为稳定 string/number ID 集合，onValueChange 返回下一集合及 source/checked/rowKey。rowLabel 和 selectAllLabel 命名原生 Checkbox，isRowSelectable 定义本页可选范围。启用 selection 后，行及 cell context 的 selected 统一由 value 计算；rowState 继续提供 tone/expanded。当前页全选、取消全选仅修改该范围，保留屏外、未知及不可选的已有 ID。 |
| 批量操作 | TableSelectionToolbar 与宿主选择集合 | count 包含屏外已选；宿主决定请求、确认、部分成功和清理。示例仅清理已确认成功项，失败项保留选择并显式重试，成功项不重放。 |
| 列表状态 | List.Root 的 separators/gap/padding；List.Item 的 selected/disabled/expanded | 保留 ul/li 语义，内容复用 Item。disabled 保护本项的 List.Action/Link，内层 List.Item 独立；任意其他交互子组件仍由宿主传 disabled。expanded 为呈现事实，实际展开按钮自己提供 aria-expanded/controls。 |
| 菜单内容 | Menu.Label / Description / Shortcut；ContextMenu 共用这些部件 | 标签和说明分开关联；快捷键只显示提示，不注册键盘绑定。Menu.View 的 description/shortcut 为非空纯文本，icon 继续使用公开图标解析。 |
| 菜单选择 | Menu.View 配置中的 checkbox、radio-group/radio | checkbox 显式 checked；radio-group 显式 value（允许 null/未知历史值），组内 radio 的 value 唯一。onAction 给出 checked/value 建议，宿主确认后更新 config；组件不擅自改选。选择项默认保持菜单展开，closeOnClick 可显式覆盖。原 item 仍默认关闭。 |
| 行操作内容 | TableAction.icon / description / shortcut | 图标参与真实按钮与测量探针，fit 策略计算实际宽度；说明与快捷键进入溢出菜单，焦点仍通过原 returnFocus 解析器返回当前可用动作。 |

按需样式：基础 critical.css 已包含列呈现；Menu 使用 floating.css，List 使用 workspace-tools.css，交互列宽使用 table-resize.css。工作台依照同一页面清单加载这些分片。列表的 list.root/item/action/link、表格的 dataTable.sortButton、菜单的 menu.label/description/shortcut/indicator 可配置主题；list.item 支持 selected/expanded，dataTable.row 支持 expanded，menu.item 支持 checked，全部沿声明位置的 ThemeScope 进入 Portal。

runtime `/data-table` 的 getDataTableSelectionState(keys,value) 与 setDataTableSelection(value,keys,checked) 可用于同一选择集合的列表视图；keys 必须由宿主限定为当前可选范围。这些纯函数不判断权限、不加载数据、不清理未知 ID。CheckboxGroup 与 DataTable 内部共用同一范围增删计算。

[关键边界测试](../tests/browser/collection-configuration.spec.mjs) · [类型与静态语义](../tests/collection-configuration.test.mjs)

## 日期范围、分栏与常用组件主题

[计划配置工作台](../examples/foundations-v5-react/plan-workbench.tsx)在 `?plan` 用同一份日期、区域和附件配置组合五类组件。宿主拥有范围、区域、分栏比例与上传 Controller；主题切换只改变呈现。附件由内存服务确认，不发送真实网络请求。计划页在窄屏初次打开时使用上下排列，之后尊重用户的方向选择。

| 能力 | 公开配置 | 规则与验收 |
| --- | --- | --- |
| 原生日期字段 | DateInput/TimeInput.fieldProps | 配置字段排列、标签操作和帮助，原生 name/ref/form/校验仍交给 Input；不把字段配置展开到 input DOM。 |
| 日期范围 | DateRangeInput.weekStartsOn / today / isDateDisabled / labels | weekStartsOn 为 0..6，today 定义初始浏览基准。min/max 与自定义禁用规则同时作用于手动输入及日历端点；范围内部的日期不被擅自删改。value 保留 ISO 日期、单端和倒置草稿；非 ISO 配置拒绝。 |
| 范围呈现 | controlSize / startFieldProps / endFieldProps / calendarProps | 字段局部布局及帮助可分别配置；calendarProps 只开放 className/style/renderDay，值与规则由范围字段接线。原单项 label 属性优先于 labels；文案独立于 locale。 |
| 范围校验 | 原生约束与只读代理 | 禁用端点、倒置、外部错误阻止提交；空校验文案回落到默认文本，不绕过有效性。只读无效值仍阻止提交且具名值进入 FormData，disabled 排除原生字段。 |
| 日历内容 | Calendar.renderDay / controlSize / style / id / ref | renderDay 仅提供非交互内容；日期 ISO 名称、选择、端点、键盘和 Controller 保持。尺寸来自显式值或 ControlSizeProvider，Popup 沿声明位置继承主题。 |
| 分栏方向及步长 | Resizable.orientation / step / disabled | horizontal 为左右排列，vertical 为上下排列，把手 ARIA 方向与排列垂直。value/min/max/step 均为百分比点；方向键按轴及 RTL 调整，Shift 十倍，Home/End 到边界。纵向需要宿主提供有界高度。 |
| 分栏手势生命周期 | 原有 value/onValueChange 与指针捕获 | 拖动实时提出比例；Escape/pointercancel/失去捕获可恢复本次手势仍拥有的起点。受控宿主可拒绝恢复。禁用、方向/边界变化、独立外部比例替换或退出会释放监听与捕获，不覆盖外部确认值；禁用把手退出 Tab。 |
| 树与附件 | TreeList、Upload 的公开主题部件 | 树的 active 为键盘游标，selected 是宿主选择，expanded 是分支状态。Upload 部件共用原 data-slot 和 Controller，样式不启动请求或生成进度；文件无效状态与只读根可配置。 |

TreeList 的未加载目录使用 `{expandable:true}` 并省略 `children`。初始展开、宿主程序展开和鼠标或键盘展开共用受控展开集合。未加载的空闲目录每次进入展开集合时调用一次 `onLoadChildren(node)`。宿主按 ID 去重、缓存、回填直接子节点，以 `loadState="loading" | "error"` 表示等待和可重试状态。等待和重试文案由 `loadingLabel/retryLabel` 提供。返回 `children:[]` 表示已加载的空目录。加载结果只更新节点，收起后的结果不会重新展开。

单击立即调用一次 `onSelect`。双击同一行共选择一次、打开一次。打开操作和右键菜单分别通过 `onRowDoubleClick(node,event)`、`onRowContextMenu(node,event)` 接入，宿主可在右键回调中阻止浏览器菜单。`renderRowActions(node)` 渲染独立行末操作。

主题部件总表与源码声明由文档守卫逐项比对，缺失、陈旧及重复部件均拒绝。部件状态元数据使用纯初始化，未使用主题编译器的普通 Button 消费不会保留整份注册表，正式独立消费者同时检查此边界。Calendar 的 day 另支持 endpoint/outside；TreeList 的 row 支持 active，item/row/toggle 支持 expanded，item/row/toggle/label 支持 selected。Upload 的 file 携带 invalid，root 携带 readOnly/disabled；Resizable.handle 携带 disabled/pressed。其余通用状态仅匹配实际携带相应事实的 DOM。

按需加载沿现有分片：Calendar 默认样式在 critical.css；浮层用 floating.css；日期范围与分栏用 workspace-tools.css，树用 collections.css，Upload 沿基础表单样式。未新增包入口、业务 Controller 或依赖。[关键边界](../tests/browser/remaining-foundations.spec.mjs) · [部件及文档守卫](../tests/remaining-foundations.test.mjs)


## 基础选项与数值配置

计划页的[执行偏好](../examples/foundations-v5-react/plan-preferences.tsx)组合下列配置，仍保存同一份计划。通知渠道、执行策略与并发数由宿主持有，NumberInput 和 Slider 共用并发值；切换尺寸或主题不重建值或输入节点。

| 入口 | 配置与边界 |
| --- | --- |
| forms 的 Checkbox / Radio / Switch / SelectableCard | label 是名称，description 独立关联为说明（包括 0）；rootProps 仅传外层 label 的 className/style，原生属性、className、ref 仍属于 input。卡片共用同一接线；标签与说明仅放非交互内容。 |
| choice-group 的 CheckboxGroup / RadioGroup | controlSize 继承或局部覆盖；orientation 默认为 horizontal，可改 vertical；纵排默认也将全选与选项列表上下放置，显式 layout 可覆盖组内布局。renderLabel/renderDescription 按纯数据 option 渲染，不改 key、name 或选择规则；requiredMessage 与 unknownSelection 可本地化。未知选择保留在宿主值中，但不伪造可提交项。 |
| 选项组必填 | 已知、未禁用的选中项才满足 required，只读已选项仍可提交；未知、禁用项及空选项不满足。只读和无可用原生项时仍校验，禁用整组则排除。提交错误显示在组内并定位首错；空错误文案回落到默认值。原生 reset 保留宿主确认值与同步 FormData。 |
| text-inputs 的 NumberInput | controlSize/rootProps/controlProps 分别配置尺寸、外层和原生输入；prefix/suffix 供非交互单位或内容，hideSteppers 仅隐藏按钮，方向键仍由原数值 Controller 处理。readonly 无效草稿和必填空值仍阻止提交并关联可见错误，requiredMessage 配置只读空值文案。 |
| slider 的 Slider.Root 与部件 | Root.controlSize 继承或局部覆盖；Label/Value/Control/Track/Indicator/Thumb 携带同一尺寸和主题部件。单值、区间、碰撞、方向、原生表单、ref 及受控变更沿用 Base UI，不增设值 owner。 |

八类主题入口见总表。Checkbox/Radio/Switch/SelectableCard 的所有部件支持 checked，Checkbox 另支持 mixed；通过原生 :checked/:indeterminate 及父 label 的 :has 匹配，支持非受控输入、外部 indeterminate 与 fieldset 禁用，不维护重复状态。disabled/readOnly/invalid/focus-visible 同样读取原生控件。hover/pressed 沿各部件实际交互区域匹配。其他组件不接受 mixed，菜单原有 checked 合同保持。

基础选项与数值输入样式仍在 critical.css，卡片和滑块使用原有 form-workflow.css。布局、文案与主题变化不新增请求、依赖或包入口。[配置边界](../tests/browser/choice-configuration.spec.mjs) · [公开契约](../tests/choice-configuration.test.mjs)


## 反馈、步骤与分页配置

[批次审核工作台](../examples/foundations-v5-react/workflow-workbench.tsx)在 `?workflow` 组合反馈、步骤、页码与审核备注。请求首次失败，显式重试后由宿主确认页码和记录；分页草稿、主题与尺寸变化不发请求。所有请求与审核均为内存演示。

| 能力 | 配置与契约 |
| --- | --- |
| 反馈尺寸与主题 | Surface、Alert、Badge、StatusDot、Skeleton、Spinner、Progress、LoadingState、EmptyState、ErrorState、DataRegion、Result 接入 controlSize 和具名部件；复合反馈内的动作继承局部尺寸。默认语义、原生属性及 ref 保持。 |
| 内容与动作槽 | Alert.heading/icon/actions 加上 children 提供内容；原生 title 仍是 tooltip 属性。ErrorState.icon/actions 扩展所属恢复操作，onRetry/retryDisabled 仍由宿主决定。EmptyState.action 和 Result.actions 保留原接口，所有槽保留 0。LoadingState.icon 未提供时使用装饰 Spinner，null 隐藏。 |
| 原生进度 | Progress 保留 value/max，省略 value 即不确定进度；不制造百分比。主题 root.color 通过 currentColor 改变填充，forced-colors 仍由系统颜色覆盖，reduced-motion 保持。StatusDot 的基础及 tone 样式归反馈基础层，独立消费不依赖 collections.css。 |
| 步骤信息 | StepperStep 增加 description/icon/status/statusLabel/disabled。status 为 pending/complete/error，由宿主提供，不能按 current 的数组位置推断；statusLabels 可本地化。未提供状态时不补造状态文本。 |
| 步骤导航 | orientation 为 horizontal/vertical，controlSize 可局部配置；只有提供 onStepChange 才生成原生按钮。Enter/Space 请求稳定 ID，current 仍由宿主确认；禁用不提出请求。OL、aria-current 和说明关联保持，默认静态用法不增加交互。 |
| 页码窗口 | Pagination.showPages / siblingCount / boundaryCount 构造两端及当前窗口；两种 count 均为 0..10，只生成有界页码，单页缺口直接显示数字，其余显示省略。showBoundaryButtons 可增加首页和末页。默认仍为前后按钮和摘要。 |
| 分页文案与摘要 | labels 本地化按钮、页码名称、跳页和错误，原 previousLabel/nextLabel 优先；showSummary/renderSummary 支持富摘要（包括 0）。controlSize 传给按钮及跳页输入，原 Controller 仍是唯一页码 owner。 |
| 手动跳页 | showJumper 的无名文本草稿不进入 FormData、不约束宿主表单。按钮或 Enter 验证 1..pageCount 的安全整数，再提出页码请求；无效值就地报错，Enter 不提交外层 form，Escape 清空草稿。拒绝请求时当前页和指示不变。 |
| 焦点与约束 | 页数或外部页码变化移除当前焦点按钮后，只在焦点退到 body 时恢复到当前页按钮/可用动作；不覆盖宿主新焦点。UI 要求规范化后的页数与页码为有限安全整数，避免无限窗口；原有 0 页数归一化合同保持。 |

主题 component/part 见总表。反馈的 tone 复用既有值，Badge 的 plain/soft 复用既有 variant。Stepper 的非 root 部件可匹配 status，current 只用于具体步骤部件和 pagination.page；indeterminate 只用于 progress.root。错误状态组合在类型与运行时均拒绝。基础反馈与分页样式沿 critical.css；Stepper 用 form-workflow.css，Result 用 extended-foundations.css。[浏览器边界](../tests/browser/feedback-navigation.spec.mjs) · [公开语义与页码窗口](../tests/feedback-navigation.test.mjs)

## 导航、浮层与高级字段配置

[同一记录配置](../examples/foundations-v5-react/advanced-record-settings.tsx)在默认 Foundations 页组合本批十九类能力，并沿用已有局部尺寸选择器。主题与只读切换保留宿主记录，不重建字段或触发请求。

| 能力 | 公开配置与约束 |
| --- | --- |
| Disclosure | controlSize、triggerProps、contentProps；呈现配置不接管 Controller、面板 ID、隐藏与回焦。展开状态出现在 root/trigger/label/indicator/content。 |
| Breadcrumbs | controlSize 贯穿组合部件、折叠菜单和图标。items 的稳定 ID、URI、路由 render、修饰键、禁用保护及 current 语义保持。 |
| Outline、TopNav | Outline 接收原生 nav 属性、ref、controlSize 和 renderLabel；current 来自实际滚动。TopNav 的 rootProps、positionerProps、portalProps、renderSection/renderLink 配置公共 peer 与内容，href 仍由 links 提供。 |
| Popover、Tooltip、HoverCard | Root.controlSize 提供局部默认；低层 Popup 和组合 Content 都投影声明位置的 ThemeScope。Content.portalProps 与 positionerProps 各控制一个内部节点；尺寸和主题不新增开关或焦点 owner。Tooltip 的稳定说明 ID 与 aria-describedby 保持。 |
| InfoTip | controlSize、openOnHover、icon、triggerProps、contentProps；默认图标只装饰，可访问名称由 label 提供，内容沿 Popover 支持交互。 |
| Cascader、Transfer | readOnly、required、form、controlSize、fieldsetProps。级联 placeholder/levelLabel/requiredMessage 可配置；只提交有效完整路径的叶子 ID。穿梭框支持搜索、动作、空文案及 renderLabel/renderDescription；过滤保留勾选，禁用及未知已选值保留。未知或禁用值不能满足必填。 |
| ColorPicker、Rating、OTPInput | 颜色支持只读、form、fieldProps、自定义色板名称和内容；value 始终为六位 hex。评分支持 required、clearLabel、scoreLabel、renderIcon 与 fieldsetProps；0 不满足必填。验证码支持只读、占位、空格内容与错误文案；一个原生输入管理数字，分格只展示宿主值。 |
| EditableText、MentionsInput | 内联编辑支持只读、保存/取消/编辑文案及 rootProps，显式保存才请求值，不加入表单草稿提交。提及输入支持只读、required、form、renderOption、suggestionsLabel 和 fieldProps；候选呈现不改变插入的 label。 |
| TagInput、DurationInput | 都支持只读、required、form、controlSize、呈现和校验文案。标签请求经宿主确认才清空草稿，重复标签不新增身份。时长按总秒数提交，units 只改名称；未完成、溢出及宿主尚未确认的草稿阻止提交。 |
| TreeMultiSelect | 支持只读、required、form、controlSize、根与弹层呈现、节点和已选内容、入口/完成/展开文案。父节点仅修改可编辑叶子，禁用和未知值保留；仅有效叶子满足必填。 |
| DateTimePicker | 增加 fieldProps 和具名主题部件，原有 Controller、日期格式、必填、草稿、嵌套 Escape 及 ref 继续由原实现管理。 |

所有高级字段接入局部尺寸与主题总表。fieldProps/fieldsetProps 只提供呈现，值、标识、禁用、必填与 form 保留在主参数；原生只读字段继续提交，禁用字段排除提交。聚合约束使用无名代理，不新增表单数据或业务状态；首个无效控件负责回焦，后续代理不抢焦点。空级联的只读错误回到分组，树多选的只读错误回到具名根区域。

专属主题状态仅接受实际事实：disclosure 的展开部件、topNav.trigger 的 peer 展开状态、outline.item/link 与 breadcrumbs.current 的当前位置、otpInput.slot 的当前输入位置。其余部件使用实际原生或 DOM 上的通用状态；主题不推断业务完成度。按需样式保持既有 critical、floating、workspace-tools、extended-foundations 和 creation-tools 分片，未新增依赖与包入口。

## 选择器与常用组合配置

[记录编辑中的复核分配](../examples/foundations-v5-react/record-assignment.tsx)在 `?forms` 共用同一份 reviewers 草稿。五种选择入口修改首席复核人，原有成员与历史身份继续保留；主题、尺寸和折叠切换不读取列表、不另建记录或 Controller。

| 范围 | 配置与约束 |
| --- | --- |
| Select | Root.controlSize 提供局部默认，Trigger.controlSize 可单独覆盖。统一 select 主题在既有 control 之外覆盖 value/icon、popup、list、item、文本/标记、分组、分隔和滚动箭头。Content.portalProps 与 positionerProps 各对应一个 peer 节点；Select Portal 的挂载合同沿用 Base UI。NativeSelect/SimpleSelect 的 control 主题和原生值不变。 |
| Combobox | Root.controlSize、Input.controlSize 和具名部件覆盖输入、动作、弹层、列表、候选、分组、空状态及标签。Content 支持 portalProps；显式容器默认保持挂载。单/多选泛型、原生 name、ref、查询及选择 Controller 保持，selected/active 读取 peer 的实际状态。 |
| GroupedCombobox | controlSize、readOnly、placeholder、renderItem、renderGroupLabel、rootProps。回调返回非交互内容，候选名称继续使用原 label，ID 与查询由宿主提供。折叠与分页仍位于 listbox 外，禁用选项不进入可选注册表。 |
| CommandPicker | controlSize、readOnly、placeholder、selectedLabel、removeLabel、renderItem/renderSelected/renderGroup、rootProps。filterItem 为 null 时接受宿主候选；缺省沿用原关键词过滤。未知已选身份保留；只读锁定输入、选择、移除及动作。IME 回车只跳过 peer 命令处理，不取消原生组字。 |
| ComplexSelector | controlSize、readOnly、form、requiredMessage、fieldProps、triggerProps、contentProps。只读保留隐藏确认值和必填约束；禁用排除提交；首个无效字段回焦，编辑模式沿原行为打开候选弹层。select 只请求 ID，宿主拒绝时不伪造确认值。 |
| Accordion、ToggleGroup | Root.controlSize，ToggleGroup.Item 可独立覆盖；状态与键盘继续归原 peer/Controller。Accordion 的 trigger/item/panel 支持 expanded；ToggleGroup.item 的 checked 对应实际 pressed。装饰箭头使用空辅助文本，按钮名称保持原内容。 |
| Avatar、AvatarGroup | 既有 size 显式优先，其次 controlSize，再继承最近作用域。Image/Fallback 继承同一尺寸；AvatarGroup 的 renderFallback 配置可见头像，renderMember 配置溢出列表的非交互内容，contentProps 配置既有 Popover。稳定 ID、成员名称与溢出入口不由回调替换。 |
| Card、CardGroup | Card.controlSize、renderTitle 和具名部件覆盖头部、标题、图标、动作、说明、正文及页脚。title 保留规范名称，description 接受行内内容，所有适用槽保留 0。CardGroup 增加 controlSize、style、section ref；原 id/className、renderCard、集合状态和原有 DOM 保持，Card 可局部覆盖尺寸。 |
| ScrollArea | Root 与 Viewport 支持 controlSize，Content 继承；滚动、原生属性/ref、focusMode 和焦点绘制保留，不增加观察者或滚动 owner。 |
| Toast | Provider、View、Viewport、Root 可设 controlSize；Root/Viewport 及定位器投影声明位置的 ThemeScope，图标、内容、标题、说明、动作、关闭与箭头均有部件。既有 render/style(state)、labels 和 renderActions 继续可用，队列、播报、暂停、超时和回焦不由主题接管。 |

Select、Combobox、GroupedCombobox、CommandPicker 的候选支持 selected/active，分别匹配实际选中或高亮属性；select.control 和 combobox.trigger 支持 expanded。静态禁用候选只有其实际属性，不虚构高亮。适用状态在类型和编译时同时校验，不能把候选状态套到分组标签或卡片标题。

局部尺寸会传给内部按钮与派生浮层，已有显式按钮 size 仍优先。头像省略 size 时现在继承最近的尺寸作用域；Toast 内置动作与关闭入口跟随本地尺寸。按需样式继续使用 critical、floating 和 collections；widgets 已包含于 critical，选择器候选尺寸样式归既有 selection 基础层。没有新增依赖或公开包入口。

## 内容、媒体与任务组件配置收尾

主题总表覆盖 140 类。每个 React 公共基础入口的配置归属及组合关系见[覆盖清单](FOUNDATION_COVERAGE.md)。结构布局原语继续使用已有语义参数和原生属性；业务整页复用其基础部件。Charts 专项优化，以及独立 RichText、Lab、Native 包仍沿用此前后置安排。

| 范围 | 本轮接入与配置 |
| --- | --- |
| 内容与阅读 | Divider、Timeline、Comment、Highlight、ExpandableText、FileCard、Markdown、Blockquote、Citation、Indicator、Timestamp、Timer、Countdown；保留文本安全、时间语义和零值槽。FileCard 支持格式化字节数、失败文案及只读移除保护。 |
| 集合与移动 | Affix、BackToTop、InfiniteScroll、VirtualList、SortableList、Masonry、OverflowList、SwipeActions、SnapPaging、MobileNav；虚拟行高与索引继续由原模型决定。InfiniteScroll 可关闭自动加载并定制状态文案；排序、分页与滑动动作可只读，分页在宿主拒绝时恢复当前页。 |
| 媒体与引导 | AspectRatio、Overlay、Thumbnail、Lightbox、Tour、ImageCompare、ImageCropper、SignaturePad、AudioPlayer、VideoPlayer；保持原生媒体、字幕、画布导出与稳定来源隔离。对比支持 ratio，裁剪、签名与移除入口支持只读，标题、动作及反馈可配置。只读裁剪仍允许导出当前确认区域。 |
| 动态表单与任务 | FormRepeater、KeyValueEditor、JsonEditor、DiffViewer、QRCode、Barcode、Kanban、NotificationCenter；保留行身份、未知列、原文差异、黑白编码矩阵和原生表单提交。行增删文案与数量错误可配置；看板支持列标题、移列及未知列文案；通知支持未读数量触发内容和已读/空态文案。 |
| 原生及轻量部件 | Table 系列、Nav、Carousel、Typography、LinkedText、Icon、Separator、Tag、Image、OverflowText、Kbd、MetricCard、ClickableCard、ButtonGroup、Copyable、BottomSheet、SearchToolbar 接入独立主题部件。已有原生属性、公开槽与 Controller 保持；原生 Table 与 DataTable 使用不同主题属性，可在同一 DOM 节点上同时生效。 |

上表前四组中的复合呈现组件提供 `controlSize` 和 `rootProps`，其中 Highlight 仅提供 mark 主题部件，OverflowList 及后表中的轻量部件沿用已有公开参数/原生属性。`rootProps` 只接收 className、style、id、title、dir、lang、aria-describedby、aria-details 与 data-*；事件、ref、可访问名称及受控值由原参数负责。原来已接收原生属性的组件仍可直接传入这些属性。AspectRatio.ratio、Overlay.point 和 VirtualList 的行高/位置优先于样式中的同名几何值。尺寸上下文通过 Provider 传给实际子控件，不增加 DOM 包装或重建宿主记录。

```tsx
const css = compileComponentTheme('content', [
  {component:'kanban',part:'heading',style:{color:'var(--action-primary)'}},
  {component:'notificationCenter',part:'title',style:{fontWeight:'var(--font-weight-heading)'}},
  {component:'swipeActions',part:'trigger',state:'expanded',style:{color:'var(--action-primary)'}},
  {component:'table',part:'row',state:'selected',style:{background:'var(--interaction-selected)'}},
]);
```

主题配置只改变呈现，不确认移列、排序、已读或表单保存；这些事实仍由宿主返回。新增基础组件必须在[公共入口覆盖守卫](../scripts/check-foundation-coverage.mjs)中明确归属，否则文档检查失败。

运行正式消费者示例 `?review&presentation`、`?assets&presentation`、`?report&presentation`，可在同一记录页切换主题和尺寸；切换保留记录、草稿和节点。[交互边界测试](../tests/browser/completion-configuration.spec.mjs)单独验证宿主拒绝、只读变更、通知 Portal 和回焦；[静态契约](../tests/completion-configuration.test.mjs)验证安全文本、原生表格共存、根属性与几何边界。
