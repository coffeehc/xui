# Astryx 基础组件对照

本表按页面要完成的操作对照 Astryx Web Core 的组件家族与 xUI 的公开 React 入口。基线为 Astryx `1f76a58` 和 xUI `e36380e`；第一批为资源目录组件，第二批为清单里的报表与资料工作台组件。复合组件按用户能完成的任务判断，子部件、主题提供器、hooks、动画工具和视觉变体不单独计数。Charts、RichText、Lab、Native 的优化另排。[Astryx 固定版本的 Core 导出](https://github.com/meta/astryx/blob/1f76a58a157155b407f4c880fa9d07f8517db698/packages/core/src/index.ts) · [xUI 公开入口](PUBLIC_API.md)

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
