# Astryx 基础组件对照

本表按页面要完成的操作对照 Astryx Web Core 的组件家族与 xUI 的公开 React 入口。前两批基线为 Astryx `1f76a58` 和 xUI `e36380e`，本轮最新映射见文末逐项表；第一批为资源目录组件，第二批为清单里的报表与资料工作台组件，第三批补充内容审核、移动操作和长列表组件。复合组件按用户能完成的任务判断，子部件、主题提供器、hooks、动画工具和视觉变体不单独计数。Charts、RichText、Lab 本轮已进入 Web 专项实现，边界见文末；Native 按用户要求不做。[Astryx 固定版本的 Core 导出](https://github.com/meta/astryx/blob/1f76a58a157155b407f4c880fa9d07f8517db698/packages/core/src/index.ts) · [xUI 公开入口](PUBLIC_API.md)

## 本批补齐

| 可用组件 | 以前需要页面自行做什么 | 现在的入口与边界 |
| --- | --- | --- |
| TreeList | 处理目录节点、键盘焦点、选择与展开之间的关系 | `/tree-list`。方向键在可见节点中浏览，Enter 或空格选中，输入名称前缀定位。宿主控制选中项和展开集合，可在种类、资源、组织层级之间复用。 |
| AvatarGroup | 把单个 Avatar 组合为具名成员组，管理显示上限和溢出成员 | `/avatar`。用稳定 ID 区分同名成员，展示图片或备用字符，多出的成员可点击或用键盘展开查看。 |
| StatusDot | 为小空间中的在线、健康或告警状态处理颜色和可访问名称 | `/feedback`。旁边已有状态文字时点为装饰，单独使用时传入 label。状态由记录提供。 |
| Kbd | 把快捷键的键帽和组合读法写到各页面 | `/display`。按顺序传入键名，可给符号组合指定完整读法。快捷键由使用它的控件处理。 |
| VisuallyHidden | 重复编写隐藏文字的 CSS 来补充按钮名称或播报 | `/display`。在辅助技术可读取的节点内放说明或动态状态。 |

公共用法和样式见[任务索引](TASKS.md#浏览树形资源目录并查看负责人)。本批只覆盖表中约定，例如头像组展示成员身份，未实现可交互头像之间的方向键切换。

<a id="后续基础组件缺口"></a>

## 报表与资料工作台组件

2026-11-16 完成第二批。下表列出原清单的 23 项组件、当前公开入口与场景。全量样式由 style.css 提供，按需加载可使用 critical.css、floating.css 和 workspace-tools.css。

| 页面任务与用法 | 公开组件 | 原有基础 | 本轮补齐的能力 |
| --- | --- | --- | --- |
| [组合动作与整卡导航](TASKS.md#组合动作与整卡导航) | ButtonGroup、ClickableCard | ToolbarGroup、Card、SelectableCard | 一个 Tab 入口操作整组按钮。卡片主操作覆盖整卡，内嵌的按钮和链接各自生效。 |
| [填写和提交日期时间范围](TASKS.md#填写和提交日期时间范围) | DateRangeInput、DateInput、TimeInput | Calendar、Input、DateTimePicker | 日期和时刻可单独编辑。范围字段连接两端原生输入、日历、清空、错误提示和表单提交。 |
| [显示时间戳和历时](TASKS.md#显示时间戳和历时) | Timestamp、Timer | 日志页面的时间格式化 | 跨页面复用带时区的绝对时间、相对时间以及从开始到现在或指定终点的历时。 |
| [预览实体和按需查看帮助](TASKS.md#预览实体和按需查看帮助) | HoverCard、InfoTip | Tooltip、Popover | 悬停和键盘聚焦可预览实体。进入卡片时可继续阅读，触屏可点击帮助入口再关闭。 |
| [预览附件和叠加媒体说明](TASKS.md#预览附件和叠加媒体说明) | Thumbnail、Lightbox、AspectRatio、Overlay | Image、Upload、Carousel | 从缩略图进入大图、逐张浏览、关闭回焦。比例容器承载媒体，覆盖说明可按边缘或坐标放置。 |
| [拖动或用键盘调整面板](TASKS.md#拖动或用键盘调整面板) | Resizable | ContentWorkspace、表格列宽 | 任意两栏均可在指定百分比范围内调宽，结果能返回宿主。 |
| [在列表中收纳放不下的条目](TASKS.md#在列表中收纳放不下的条目) | List、OverflowList | Item、TableActions、Breadcrumbs | 普通行可整行导航或执行动作。容器缩窄时自动收纳超出宽度的条目，由页面决定如何呈现。 |
| [在正文目录和分栏顶栏间导航](TASKS.md#在正文目录和分栏顶栏间导航) | Outline、TopNav | NavigationMenu、AppHeader | 独立滚动容器内的当前标题可同步到页内目录，顶栏菜单按可用宽度排列链接分组。 |
| [在字段弹层里从树或网格选值](TASKS.md#在字段弹层里从树或网格选值) | ComplexSelector | Dialog、Combobox、TreeList | 由宿主提供选择结构，字段负责提交选值、取消和回焦。工作台采用地区树。 |
| [拖动底部面板到停靠高度](TASKS.md#拖动底部面板到停靠高度) | BottomSheet | Sheet 和筛选底部弹层 | 通用内容可拖动到多个停靠高度、用键盘切换，并在面板内部滚动。 |
| [呈现引文来源和选择标记](TASKS.md#呈现引文来源和选择标记) | Blockquote、Citation、Indicator | Typography、LinkedText、Checkbox、Radio | 引文可带出处，行内引用保留安全链接。独立标记可呈现单选、复选和混合状态。 |

[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [浏览器用例](../tests/browser/report-workbench.spec.mjs)

## 已有入口可以完成的基础任务

| 任务 | xUI 入口 |
| --- | --- |
| 页面骨架、导航、分栏、滚动、分页、面包屑、可折叠内容 | AppShell、MenuLayout、ContentWorkspace、Stack、Grid、ScrollArea、Pagination、Breadcrumbs、Disclosure、Accordion |
| 按钮、单选多选、开关、切换、文本与数字输入、文件、选择与联想 | Button、IconButton、RadioGroup、CheckboxGroup、Switch、ToggleGroup、InputGroup、NumberInput、Upload、Select、Combobox、Tokenizer |
| 搜索、命令、组合筛选、菜单、确认或侧栏 | CommandPicker、QueryForm、FilterBuilder、Menu、TableActions、ContextMenu、AlertDialog、Dialog、Sheet |
| 表格、元数据、标签页、通知、加载、代码、轮播 | Table、DataTable、VirtualTable、MetadataList、Tabs、Alert、Toast、Progress、Skeleton、CodeBlock、Carousel |
| 多步流程、卡片选项、单值或区间调整 | Stepper、SelectableCard、Slider，见[通知规则场景](FOUNDATIONS_V5.md#步骤选项卡片与滑块)。 |


## 内容审核工作台组件

2026-11-16 继续补充 22 个基础组件。宿主拥有表单值、选中身份、记录、上传状态和加载请求。UI 层负责输入、布局、焦点、滚动及局部交互。复用现有 Field、Input、Textarea、Checkbox、Button、CodeBlock 和 Table。全量 style.css 已包含本批样式，按需加载使用 critical.css 和 extended-foundations.css。

| 页面任务 | 本批组件 | 入口与约定 |
| --- | --- | --- |
| 按分类逐级选择、分配审核人员 | Cascader、Transfer | /advanced-fields。级联只提交有效叶子 ID。穿梭框支持两栏筛选和批量移动，保留禁用项及未知已选 ID。 |
| 填写验证码、评分和颜色 | OTPInput、Rating、ColorPicker | /advanced-fields。验证码保留单一原生输入、粘贴和自动填充。评分使用原生单选键盘语义。颜色使用浏览器选择器和可选色板。 |
| 行内编辑和提及人员 | EditableText、MentionsInput | /advanced-fields。保存、放弃和回焦完整。提及建议可用方向键和 Enter 插入，输入法组合期间保留正常输入。 |
| 移动端展开操作和翻阅检查项 | SwipeActions、SnapPaging、MobileNav | /mobile-navigation。滑动展开具名操作，横向分页保留当前索引，移动导航保留原生链接。 |
| 固定工具区、回顶部和加载长队列 | Affix、BackToTop、InfiniteScroll、VirtualList | /collection-tools。按容器吸附及滚动，加载串行化和失败重试，固定行高虚拟列表保留集合位置与仍存在的焦点行。 |
| 展示审核记录和附件 | Timeline、Comment、Result、FileCard | /content-display。时间线、评论、完成结果和附件状态各有语义边界。 |
| 查找与展开正文、区分资料分组 | Highlight、ExpandableText、Divider | /content-display。字面高亮、Unicode 码点截取、水平或垂直语义分隔线。 |
| 渲染结构化正文 | Markdown | /markdown。CommonMark、GFM 表格与任务列表，复用 CodeBlock 与 Table，采用解析器默认的 URL 安全处理。 |

[内容审核工作台](../examples/foundations-v5-react/content-review.tsx) · [行为验证](../tests/browser/content-review.spec.mjs) · [边界与公开入口](../tests/extended-foundations.test.mjs)

## Astryx Core 逐项能力映射

本次重新核对 Astryx 固定提交 3137fe0df113f955b8a82f3401fd3cfe10f28838 的根入口，按组件或能力目录归并得到 101 项，包含单独导出的 Toast。排除了类型、providers、context、通用 hooks、utils、theme、i18n、动画和重排工厂。目录数与 React 根导出数量的统计口径不同。下表逐项说明页面能力的对应入口，名称相同也需按各自公开契约接入。[Astryx Core 导出](https://github.com/meta/astryx/blob/3137fe0df113f955b8a82f3401fd3cfe10f28838/packages/core/src/index.ts)

| Astryx 家族 | xUI 对应能力 | xUI 子入口 | 边界 |
| --- | --- | --- | --- |
| AppShell | AppShell | `/layout` | 基础页面任务已有公开实现。 |
| AspectRatio | AspectRatio | `/media-viewer` | 基础页面任务已有公开实现。 |
| Avatar | Avatar | `/avatar` | 基础页面任务已有公开实现。 |
| AvatarGroup | AvatarGroup | `/avatar` | 基础页面任务已有公开实现。 |
| Badge | Badge | `/feedback` | 基础页面任务已有公开实现。 |
| Banner | Alert | `/feedback` | 基础页面任务已有公开实现。 |
| Blockquote | Blockquote | `/reading` | 基础页面任务已有公开实现。 |
| BottomSheet | BottomSheet | `/bottom-sheet` | 基础页面任务已有公开实现。 |
| Breadcrumbs | Breadcrumbs | `/navigation` | 基础页面任务已有公开实现。 |
| Button | Button | `/button` | 基础页面任务已有公开实现。 |
| ButtonGroup | ButtonGroup | `/action-group` | 基础页面任务已有公开实现。 |
| IconButton | IconButton | `/button` | 基础页面任务已有公开实现。 |
| Card | Card | `/display` | 基础页面任务已有公开实现。 |
| ClickableCard | ClickableCard | `/action-group` | 基础页面任务已有公开实现。 |
| Carousel | Carousel | `/carousel` | 基础页面任务已有公开实现。 |
| SnapPaging | SnapPaging | `/mobile-navigation` | 整页原生滚动吸附；Astryx 另有 Carousel 逐项吸附及自定义惯性控制。 |
| Calendar | Calendar | `/calendar` | 基础页面任务已有公开实现。 |
| Center | Stack | `/layout` | 使用 Stack 的 align 与 justify 组合居中。 |
| CodeBlock | CodeBlock | `/display` | 基础页面任务已有公开实现。 |
| CommandPalette | CommandPicker | `/command` | 基础页面任务已有公开实现。 |
| ComplexSelector | ComplexSelector | `/selector` | 基础页面任务已有公开实现。 |
| Chat | ChatMessage、ChatComposer、ChatToolCalls | `/chat` | 消息、工具调用和输入器可组合，具体对话请求由宿主拥有。 |
| Markdown | Markdown | `/markdown` | 基础页面任务已有公开实现。 |
| Citation | Citation | `/reading` | 基础页面任务已有公开实现。 |
| CheckboxInput | Checkbox | `/forms` | 基础页面任务已有公开实现。 |
| CheckboxList | CheckboxGroup | `/choice-group` | 基础页面任务已有公开实现。 |
| Collapsible | Disclosure | `/navigation` | 基础页面任务已有公开实现。 |
| RadioList | RadioGroup | `/choice-group` | 基础页面任务已有公开实现。 |
| Resizable | Resizable | `/panels` | 基础页面任务已有公开实现。 |
| ScrollableArea | ScrollArea | `/scroll-area` | 基础页面任务已有公开实现。 |
| Divider | Divider | `/content-display` | 基础页面任务已有公开实现。 |
| VisuallyHidden | VisuallyHidden | `/display` | 基础页面任务已有公开实现。 |
| EmptyState | EmptyState | `/feedback` | 基础页面任务已有公开实现。 |
| Lightbox | Lightbox | `/media-viewer` | 基础页面任务已有公开实现。 |
| Link | Typography.Link | `/display` | 基础页面任务已有公开实现。 |
| List | List | `/lists` | 基础页面任务已有公开实现。 |
| MetadataList | MetadataList | `/display` | 基础页面任务已有公开实现。 |
| NavIcon | Icon | `/display` | 基础页面任务已有公开实现。 |
| NavMenu | Menu | `/menu` | 基础页面任务已有公开实现。 |
| Slider | Slider | `/slider` | 基础页面任务已有公开实现。 |
| Stack | Stack | `/layout` | 基础页面任务已有公开实现。 |
| Stepper | Stepper | `/navigation` | 基础页面任务已有公开实现。 |
| Switch | Switch | `/forms` | 基础页面任务已有公开实现。 |
| DateInput | DateInput | `/date-fields` | 基础页面任务已有公开实现。 |
| DateTimeInput | DateTimePicker | `/date-time` | 基础页面任务已有公开实现。 |
| DateRangeInput | DateRangeInput | `/date-fields` | 基础页面任务已有公开实现。 |
| Field | Field | `/forms` | 基础页面任务已有公开实现。 |
| FileInput | Upload | `/upload` | 基础页面任务已有公开实现。 |
| FormLayout | FormLayout | `/forms` | 基础页面任务已有公开实现。 |
| Grid | Grid | `/layout` | 基础页面任务已有公开实现。 |
| Section | Section | `/layout` | 基础页面任务已有公开实现。 |
| SegmentedControl | ToggleGroup | `/toggle-group` | 基础页面任务已有公开实现。 |
| SelectableCard | SelectableCard | `/forms` | 基础页面任务已有公开实现。 |
| Selector | Select | `/select` | 基础页面任务已有公开实现。 |
| MultiSelector | Tokenizer | `/tokenizer` | 基础页面任务已有公开实现。 |
| Icon | Icon | `/display` | 基础页面任务已有公开实现。 |
| InfoTip | InfoTip | `/preview` | 基础页面任务已有公开实现。 |
| Indicator | Indicator | `/reading` | 基础页面任务已有公开实现。 |
| InputGroup | InputGroup | `/forms` | 基础页面任务已有公开实现。 |
| Item | Item | `/display` | 基础页面任务已有公开实现。 |
| Swipe | SwipeActions | `/mobile-navigation` | 当前提供滑动展开动作；Astryx 另有通用手势、释放速度和弹簧控制。 |
| Text | Typography.Text | `/display` | 基础页面任务已有公开实现。 |
| TextInput | Input | `/forms` | 基础页面任务已有公开实现。 |
| TabList | Tabs | `/tabs` | 基础页面任务已有公开实现。 |
| TextArea | Textarea | `/forms` | 基础页面任务已有公开实现。 |
| TimeInput | TimeInput | `/date-fields` | 基础页面任务已有公开实现。 |
| NumberInput | NumberInput | `/text-inputs` | 基础页面任务已有公开实现。 |
| Table | Table、DataTable、VirtualTable | `/table`、`/data-table` | 基础页面任务已有公开实现。 |
| ToggleButton | ToggleGroup.Item | `/toggle-group` | 基础页面任务已有公开实现。 |
| Token | Tag | `/display` | 基础页面任务已有公开实现。 |
| Typeahead | Combobox | `/combobox` | 基础页面任务已有公开实现。 |
| Tokenizer | Tokenizer | `/tokenizer` | 基础页面任务已有公开实现。 |
| Thumbnail | Thumbnail | `/media-viewer` | 基础页面任务已有公开实现。 |
| PowerSearch | SearchToolbar、FilterBuilder | `/search-toolbar` | 搜索工具栏与条件树组合，查询语法及数据请求由宿主决定。 |
| TreeList | TreeList | `/tree-list` | 基础页面任务已有公开实现。 |
| Kbd | Kbd | `/display` | 基础页面任务已有公开实现。 |
| AlertDialog | AlertDialog | `/alert-dialog` | 基础页面任务已有公开实现。 |
| Dialog | Dialog | `/dialog` | 基础页面任务已有公开实现。 |
| ContextMenu | ContextMenu | `/context-menu` | 基础页面任务已有公开实现。 |
| DropdownMenu | Menu | `/menu` | 基础页面任务已有公开实现。 |
| Drawer | Sheet | `/sheet` | 基础页面任务已有公开实现。 |
| MoreMenu | TableActions、Menu | `/table`、`/menu` | 行操作使用 TableActions，独立动作使用 Menu。 |
| Toolbar | Toolbar | `/layout` | 基础页面任务已有公开实现。 |
| TopNav | TopNav | `/document-nav` | 基础页面任务已有公开实现。 |
| SideNav | NavigationMenu | `/menu-layout` | 基础页面任务已有公开实现。 |
| MobileNav | MobileNav | `/mobile-navigation` | 基础页面任务已有公开实现。 |
| Pagination | Pagination | `/navigation` | 基础页面任务已有公开实现。 |
| ProgressBar | Progress | `/feedback` | 基础页面任务已有公开实现。 |
| Layout | Stack、Grid、Container、ContentWorkspace | `/layout` | 布局按用途组合。 |
| Popover | Popover | `/popover` | 基础页面任务已有公开实现。 |
| HoverCard | HoverCard | `/preview` | 基础页面任务已有公开实现。 |
| Tooltip | Tooltip | `/tooltip` | 基础页面任务已有公开实现。 |
| Skeleton | Skeleton | `/feedback` | 基础页面任务已有公开实现。 |
| StatusDot | StatusDot | `/feedback` | 基础页面任务已有公开实现。 |
| Spinner | Spinner | `/feedback` | 基础页面任务已有公开实现。 |
| Timestamp | Timestamp | `/time-display` | 基础页面任务已有公开实现。 |
| Timer | Timer | `/time-display` | 基础页面任务已有公开实现。 |
| Overlay | Overlay | `/media-viewer` | 基础页面任务已有公开实现。 |
| Outline | Outline | `/document-nav` | 基础页面任务已有公开实现。 |
| OverflowList | OverflowList | `/lists` | 基础页面任务已有公开实现。 |
| Toast | Toast | `/toast` | 基础页面任务已有公开实现。 |

本轮在上述映射之外增加了级联、穿梭、验证码、颜色、评分、行内编辑、提及、长列表和内容审核等用途。配置深度与手势物理效果仍按后续需求继续扩展。


## 素材发布与采集组件

2026-11-16 补充 12 个独立组件，React 根入口大写组件导出由 188 增至 200。新增 /creation-fields、/arrange、/creative-media 三个按用途入口，Countdown 接入已有 /time-display。底层复用表单、标签、弹层、Disclosure、Slider、AspectRatio 与受控表单默认值同步。完整 style.css 已包含样式，按需使用 critical.css 与 creation-tools.css。

| 页面任务 | 新增组件 | 公开约定 |
| --- | --- | --- |
| 创建自由标签、选择多个树形叶子 | TagInput、TreeMultiSelect | 标签按完整文本去重。树形多选父级对可编辑叶子联动，禁用与未知的已选身份保留。 |
| 编辑跨日时长、显示发布倒计时 | DurationInput、Countdown | 时长以非负整数总秒数提交，编辑任意一段时保留其他段。截止时刻用毫秒或 Date，完成回调一次并停止计时器。 |
| 调整发布顺序和展示素材集 | SortableList、Masonry | 稳定 itemKey 保留身份，原生拖放或上移下移更新同一数组。瀑布流使用 CSS 列，DOM 顺序保留。 |
| 分步引导用户定位页面任务 | Tour | 宿主提供目标解析与步骤，滚动到目标并随滚动和尺寸变化更新标记。弹层管理键盘焦点，结束回到入口。 |
| 比较图片和裁剪导出 | ImageCompare、ImageCropper | 对比值为 0 至 100。裁剪为归一化坐标，可拖动、用方向键和范围控件调整，导出真实 PNG。 |
| 采集可撤销的签名笔画 | SignaturePad | 笔画保存归一化点，指针与 Enter、方向键采集，支持撤销和清空，按 name 提交 JSON。 |
| 播放素材与查看文字稿 | AudioPlayer、VideoPlayer | 使用原生播放、字幕和事件，来源对应的失败反馈隔离，文字稿可展开。 |

[素材发布工作台](../examples/foundations-v5-react/asset-workbench.tsx) · [流程用例](../tests/browser/asset-workbench.spec.mjs) · [边界用例](../tests/browser/creation-boundaries.spec.mjs)

图片裁剪导出需要来源允许 canvas 读取，远程源按其 CORS 配置执行，失败保留裁剪值。音视频编解码取决于浏览器，签名采集返回笔画模型，由宿主决定持久化方式。SortableList 的触屏路径使用具名移动按钮，拖放使用浏览器原生 Drag and Drop。


## 配置发布组件

2026-11-16 补充 8 项通用组件，React 根入口大写组件导出从 200 增至 208。新增 dynamic-form、diff-viewer、machine-code、work-queue 四个子入口。复用 Field、Textarea、Toolbar、Table、Popover、Badge 和受控表单默认值同步，键值编辑再复用本批 FormRepeater。

按需加载优化后，另有 qr-code、barcode、form-repeater、key-value-editor、json-editor、kanban、notification-center 七个细入口。分组及根入口保留相同实现，组件数量仍为 208；二维码与条码的编码依赖分离，普通字段与看板不再带入弹层选择器。[入口与页面加载约定](ADOPTION.md#包与正式入口)

| 页面任务 | 新增组件 | 公开约定 |
| --- | --- | --- |
| 动态增加和删除表单行 | FormRepeater | 宿主持有稳定行身份和数据，组件处理数量约束与增删后的焦点。 |
| 编辑键值配置 | KeyValueEditor | 保留行 ID、键、值和顺序，空键及按去除首尾空白比较的重复键阻止原生提交。 |
| 编辑和显式应用 JSON | JsonEditor | 按 JavaScript JSON 语义解析和格式化，保留无效原文，显式应用才交出解析值。 |
| 查看原文差异 | DiffViewer | 按行呈现增删、前后行号和末尾换行事实。长行独立横向滚动，原文作为文本渲染。 |
| 显示可读取的编码 | QRCode、Barcode | 二维码为本地标准编码，Barcode 使用 CODE128 的非空 ASCII 输入；图片包含静区与标准黑白信号。 |
| 按列展示和移动任务 | Kanban | 宿主处理移列，原生选择器与拖放共用事件，未知列任务保留在未分类区，禁用列不能作为目标。 |
| 集中查看和标记消息 | NotificationCenter | 消息与已读状态归宿主，单条及全部标记后保持浮层焦点，失败反馈由宿主提供。 |

完整 style.css 已包含样式。按需加载 critical.css、floating.css、configuration-tools.css。辅助技术隐藏文字与原生校验代理收归 base.css，基础控件可以独立消费。编码采用 qrcode 1.5.4、JsBarcode 3.12.3，差异算法采用 jsdiff 9.0.0。[二维码编码实现](https://github.com/soldair/node-qrcode) · [条码编码实现](https://github.com/lindell/JsBarcode) · [差异实现](https://github.com/kpdecker/jsdiff)

[配置发布工作台](../examples/foundations-v5-react/config-workbench.tsx) · [工作台流程](../tests/browser/config-workbench.spec.mjs) · [边界与独立解码](../tests/browser/configuration-boundaries.spec.mjs)


## Web 专项补齐（2026-11-17）

按 Astryx charts 的共享比例尺思想，将已有 D3 图表扩展为混合、面积、分类点、环、散点、OHLC，合计 9 个图表入口。RichText 使用 Lexical 的 editor/view/Markdown 边界；CodeEditor 使用 CodeMirror 标准扩展。Lab 补齐表情、评论组合、民用日期日程和有界日志流；已有同用途组件继续复用。本轮不宣称覆盖 Astryx 的全部图表、编辑节点、小时排班或高密度 GL/3D；Native 明确排除。公开运行时值与主题部件由实时覆盖表和校验器核对，复合子部件不另计组件数。

为保持按需消费，RichText 和 CodeEditor 只从专项入口提供，可选 peer 不强加给普通根入口、Button 或 Lab。查看 [职责与验收范围](SPECIALTIES_V5.md)、[专项公开入口](PUBLIC_API.md#web-专项入口) 和 [三个正式页面](../examples/foundations-v5-react/pages.json)。
