# Astryx 基础组件对照

本表按页面要完成的操作对照 Astryx Web Core 的组件家族与 xUI 的公开 React 入口。基线为 Astryx `1f76a58` 和 xUI `e36380e`；表中“本批”指该 xUI 基线之后的资源目录组件。复合组件按用户能完成的任务判断，子部件、主题提供器、hooks、动画工具和视觉变体不单独计数。Charts、RichText、Lab、Native 的优化另排。[Astryx 固定版本的 Core 导出](https://github.com/meta/astryx/blob/1f76a58a157155b407f4c880fa9d07f8517db698/packages/core/src/index.ts) · [xUI 公开入口](PUBLIC_API.md)

## 本批补齐

| 可用组件 | 以前需要页面自行做什么 | 现在的入口与边界 |
| --- | --- | --- |
| TreeList | 处理目录节点、键盘焦点、选择与展开之间的关系 | `/tree-list`。方向键在可见节点中浏览，Enter 或空格选中，输入名称前缀定位。宿主控制选中项和展开集合，可在种类、资源、组织层级之间复用。 |
| AvatarGroup | 把单个 Avatar 组合为具名成员组，管理显示上限和溢出成员 | `/avatar`。用稳定 ID 区分同名成员，展示图片或备用字符，多出的成员可点击或用键盘展开查看。 |
| StatusDot | 为小空间中的在线、健康或告警状态处理颜色和可访问名称 | `/feedback`。旁边已有状态文字时点为装饰，单独使用时传入 label。状态由记录提供。 |
| Kbd | 把快捷键的键帽和组合读法写到各页面 | `/display`。按顺序传入键名，可给符号组合指定完整读法。快捷键由使用它的控件处理。 |
| VisuallyHidden | 重复编写隐藏文字的 CSS 来补充按钮名称或播报 | `/display`。在辅助技术可读取的节点内放说明或动态状态。 |

公共用法和样式见[任务索引](TASKS.md#浏览树形资源目录并查看负责人)。本批只覆盖表中约定，例如头像组展示成员身份，未实现可交互头像之间的方向键切换。

## 后续基础组件缺口

排序依据是能增加多少常见页面的交互选择，以及现有公开组件能承接到哪一步。每一行都是可独立交付的页面任务。

| 顺序 | Astryx 对照 | xUI 已有基础 | 待补的公开能力 |
| --- | --- | --- | --- |
| 优先 | ButtonGroup、ClickableCard | ToolbarGroup 可摆放动作，Card 支持页脚按钮，SelectableCard 可做表单选项 | 连接为一组、用单个 Tab 入口和方向键操作的动作按钮；整卡有主动作且内部次要链接或按钮仍可独立操作。 |
| 优先 | DateRangeInput、DateInput、TimeInput | Calendar 支持范围，Input 支持原生日期和时间，DateTimePicker 可编辑日期时间 | 一个可提交起止值、可清空、可关联字段错误的范围字段；独立日期和时间字段还可统一键入、校验与窄屏选择器。 |
| 优先 | Timestamp、Timer | 日志和详情可展示宿主格式化的文本 | 带机器可读值、时区和相对时间的通用时间戳；可显示任务已用时间的计时组件。 |
| 优先 | HoverCard、InfoTip | Tooltip、Popover 提供浮层和定位 | 指针移入或键盘聚焦时预览实体，移入内容仍能阅读；帮助入口可在触屏点击固定、再次关闭。 |
| 优先 | Thumbnail、Lightbox | Image 有加载、失败和比例，Upload 管上传，Carousel 管切换 | 附件缩略图的打开和移除；从缩略图进入大图、切换后关闭并回到入口。 |
| 优先 | Resizable | ContentWorkspace 可随容器重排，表格可调列宽 | 任意相邻面板的指针和键盘调宽、范围约束与尺寸回传。 |
| 后续 | List、OverflowList | Item 可组装记录；TableActions 和 Breadcrumbs 各自处理溢出 | 通用的列表与可交互行；按容器实测宽度保留可见项，并交给宿主呈现剩余项。 |
| 后续 | Outline、ComplexSelector | NavigationMenu 可做应用导航，Dialog、Combobox 可承载选择 | 随正文滚动标记当前标题的页内目录；可容纳树或网格选择器的字段弹层及回焦。 |
| 后续 | AspectRatio、Overlay | Image 自带缩放比例，布局容器可承载媒体 | 为视频、嵌入内容或占位符预留比例；按媒体区域或坐标放置说明和标记。 |
| 后续 | Blockquote、Citation、Indicator | Typography、LinkedText、Checkbox、Radio 提供文字、链接和选中态 | 带出处的语义引文、行内来源引用、可独立使用的选择标记。 |
| 后续 | TopNav、BottomSheet | AppHeader、NavigationMenu、Sheet 和筛选底部弹层已覆盖基础导航和上下文详情 | 带分栏内容的大型顶栏菜单；供任意内容使用、可在多个停靠高度之间拖动的底部面板。 |

前三个适合接续的交付场景是列表里的连接动作组、卡片主次操作和报表日期范围。它们分别验证键盘逐项操作、嵌套链接的独立激活以及范围表单的提交与清空。[ButtonGroup](https://github.com/meta/astryx/blob/1f76a58a157155b407f4c880fa9d07f8517db698/docs/specs/components/ButtonGroup/ButtonGroup.spec.md) · [ClickableCard](https://github.com/meta/astryx/blob/1f76a58a157155b407f4c880fa9d07f8517db698/docs/specs/components/ClickableCard/ClickableCard.spec.md) · [DateRangeInput](https://github.com/meta/astryx/blob/1f76a58a157155b407f4c880fa9d07f8517db698/docs/specs/components/DateRangeInput/DateRangeInput.spec.md)

## 已有入口可以完成的基础任务

| 任务 | xUI 入口 |
| --- | --- |
| 页面骨架、导航、分栏、滚动、分页、面包屑、可折叠内容 | AppShell、MenuLayout、ContentWorkspace、Stack、Grid、ScrollArea、Pagination、Breadcrumbs、Disclosure、Accordion |
| 按钮、单选多选、开关、切换、文本与数字输入、文件、选择与联想 | Button、IconButton、RadioGroup、CheckboxGroup、Switch、ToggleGroup、InputGroup、NumberInput、Upload、Select、Combobox、Tokenizer |
| 搜索、命令、组合筛选、菜单、确认或侧栏 | CommandPicker、QueryForm、FilterBuilder、Menu、TableActions、ContextMenu、AlertDialog、Dialog、Sheet |
| 表格、元数据、标签页、通知、加载、代码、轮播 | Table、DataTable、VirtualTable、MetadataList、Tabs、Alert、Toast、Progress、Skeleton、CodeBlock、Carousel |
| 多步流程、卡片选项、单值或区间调整 | Stepper、SelectableCard、Slider，见[通知规则场景](FOUNDATIONS_V5.md#步骤选项卡片与滑块)。 |
