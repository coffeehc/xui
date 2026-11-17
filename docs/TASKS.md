# 按任务查组件和用法

从要完成的操作或已知组件名查找。可以描述触发动作和预期结果，例如“按回车才加载结果”，也可以明确排除某种交互，例如“不要即时筛选”。组合任务可以命中多项。每项给出公开导入、接线要点，以及同一版本的用法、示例和验收项。

查看所有运行时公开组件的主题接入、组合覆盖与未独立设皮肤的结构入口：[公共基础出口覆盖清单](FOUNDATION_COVERAGE.md)。

在 xui 仓库根运行 `node .agents/skills/adopt-xui/scripts/find-task.mjs "手动查询列表和行详情"`。省略查询词可列出任务。消费固定版本时，传入 `--archive <归档目录>/source/xui-source.tar` 读取该提交的索引，结果中的链接相对于该版本的 `docs/TASKS.md`。

| 通用说法 | 候选任务 | 选型依据 |
| --- | --- | --- |
| 查询、搜索、筛选、过滤 | [手动查询列表](#手动查询列表)、[输入时即时筛选列表](#输入时即时筛选列表) | 先看现有列表何时更新结果。点击查询或按回车才更新时用 QueryForm，字段一改就更新时用 SearchToolbar。新增条件沿用现有交互。 |

## 手动查询列表

关键词：手动查询、手动搜索、手动提交、点击查询、点查询、提交查询、提交筛选、手动筛选、查询按钮、查询列表、草稿条件、manual query

触发动作：回车、Enter、点击按钮、点按钮、按按钮、点击搜索、点搜索、提交
预期结果：加载结果、加载列表、才加载、再加载、读取列表、读取结果、查询、搜索、过滤、筛选、刷新列表、显示结果、条件生效、才生效、再查、才查

```tsx
import { QueryForm, QueryField } from '@coffeehc/xui-react/search-toolbar';
import { DataTable } from '@coffeehc/xui-react/data-table';
```

在 `pageToolbar` 放一个 `QueryForm`，字段放入 `fields`，提交按钮放入 `actions`。编辑或重置只更新草稿，提交时才读取。用已提交条件驱动结果表、刷新和分页。

[查询页用法](ADOPTION.md#手动查询页接入4220) · [查询表示例](../examples/query-page-react/app.tsx) · [QUERY-001、QUERY-010、QUERY-020](ADOPTION_CHECKLIST.md#手动查询页逐项检查)

## 打开表格行详情并返回原行

关键词：行详情、查看详情、看详情、查看明细、打开详情、记录详情、结果详情、详情抽屉、回到原行、返回原行、回焦、焦点返回、row detail、row details

相关主题：详情、明细、抽屉

触发动作：点开、打开一行、点击行、点击记录、双击、选中、打开记录
预期结果：明细、详情、详细信息

```tsx
import { DataTable } from '@coffeehc/xui-react/data-table';
import { Button } from '@coffeehc/xui-react/button';
import { Sheet } from '@coffeehc/xui-react/sheet';
import { Item, MetadataList } from '@coffeehc/xui-react/display';
```

在主列用 `Item` 组合标题按钮和记录标识，在 `Sheet.Body` 用 `MetadataList.Entry` 配对字段名与值。在列的 `cell` 中用按钮打开当前记录，保存该按钮的引用。宿主控制选中的记录和 `Sheet.Root` 的开关，`Sheet.Content.finalFocus` 指回打开详情的按钮。关闭后可从原行继续键盘操作。

[记录展示用法](FOUNDATIONS_V5.md#记录展示) · [Sheet 用法](COMPONENTS.md#弹层与工具栏) · [结果行与详情示例](../examples/query-page-react/app.tsx) · [OVERLAY-004](ADOPTION_CHECKLIST.md#表单数据表格和弹层) · [关闭后回焦用例](../tests/browser/query-page.spec.mjs)

## 在列表主列组合记录条目，展示只读字段

关键词：记录条目、列表条目、主列标题、条目操作、只读字段、名称和值、元数据列表、键值对

```tsx
import { Item, MetadataList } from '@coffeehc/xui-react/display';
```

用 Item 的 title、description、metadata 和 actions 排列列表或表格主列的记录。将只读字段放入 MetadataList，每个 Entry 用 label 命名，值作为 children。用 gap 配置密度，测试长值、窄容器和条目操作的键盘焦点。

[参数与主题部件](FOUNDATIONS_V5.md#记录展示) · [记录主列及只读字段示例](../examples/query-page-react/app.tsx) · [独立条目操作示例](../examples/foundations-v5-react/app.tsx) · [SLOT-002、SLOT-004、SLOT-007](ADOPTION_CHECKLIST.md#每个页面和组件的-slot-矩阵)

## 用可移除标签编辑多个筛选条件

关键词：结构化筛选、标签筛选、多值筛选、筛选标签、搜索多选、可移除标签、tokenizer、filter tokens

```tsx
import { Tokenizer } from '@coffeehc/xui-react/tokenizer';
```

把候选 ID 与显示名称分开，value 绑定该字段的草稿数组。输入时搜索候选，选择或移除只更新草稿。手动查询页通过已有 QueryForm 提交所有字段。StructuredLogExplorer 可按字段配置 tokenFilters。

[字段配置](FOUNDATIONS_V5.md#可搜索的多值筛选) · [日志筛选示例](../examples/log-react/app.tsx) · [LOG-QUERY-001、LOG-QUERY-005](ADOPTION_CHECKLIST.md)

## 将次要行操作收入更多菜单

关键词：行操作溢出、折叠行操作、更多操作、更多菜单、动作收纳、按内容收纳、逐项折叠、row actions、overflow actions

```tsx
import { TableActions } from '@coffeehc/xui-react/table';
```

把可用动作作为 items 传入，按任务优先级设置 placement，在 overflow 指定入口名称。用 strategy=fit 按实际宽度逐项收纳，或用 collapseBelow 指定一起折叠的阈值。打开详情与确认后沿用原行的回焦函数。原有 rowActions 自定义节点仍可常驻。

[配置与示例](FOUNDATIONS_V5.md#行操作与溢出菜单) · [API Key 行操作](../examples/api-key-react/app.tsx) · [SLOT-002、SLOT-007](ADOPTION_CHECKLIST.md#每个页面和组件的-slot-矩阵)

## 输入时即时筛选列表

关键词：即时筛选、实时筛选、边输边筛、边输入边筛选、搜索工具栏、即时搜索、live filter

触发动作：输入时、键入时、打字时、输入关键字时、输入关键词时、边输、边打字、每输入一个字、随输入
预期结果：过滤、筛选、搜索、更新列表

```tsx
import { SearchToolbar } from '@coffeehc/xui-react/search-toolbar';
```

把输入控件放入 `search`，常用操作放入 `actions`，更多条件放入 `advanced`。宿主用字段变化更新筛选；页面与结果表共用一处工具栏。

[SearchToolbar 用法](COMPONENTS.md#searchtoolbar) · [工具栏示例](../examples/search-toolbar-react/app.tsx) · [TOOLBAR-001、TOOLBAR-004](ADOPTION_CHECKLIST.md#页面标题工具栏与卡片)

## 用卡片展示和刷新记录集合

关键词：卡片列表、卡片集合、卡片网格、卡片刷新、card grid

相关主题：卡片、网格

```tsx
import { CardGroup } from '@coffeehc/xui-react/card-group';
```

通过 `rowKey` 提供稳定记录标识，用 `renderCard` 返回每张卡的内容和操作。同范围刷新时保留已有卡片，宿主负责数据读取和分页。

[CardGroup 用法](COMPONENTS.md#cardgroup) · [卡片集合示例](../examples/card-group-react/app.tsx) · [CGROUP-001、CGROUP-004](ADOPTION_CHECKLIST.md#卡片集合逐项检查)

## 配置业务日志列表的展示列

关键词：业务日志、审计事件列表、日志列、日志格式化、business log

相关主题：审计事件、日志展示

```tsx
import { BusinessLogExplorer } from '@coffeehc/xui-react/business-log';
```

在 `list` 中配置展示列、顺序和格式化。沿用现有 Controller 的筛选、详情与分页，让展示格式独立于原始记录。

[业务日志列用法](COMPONENTS.md#业务日志列定义与查询-slot4234) · [业务日志示例](../examples/business-log-react/app.tsx) · [BIZ-LIST-001、BIZ-LIST-002](ADOPTION_CHECKLIST.md#业务日志列表展示逐项检查)

## 在富内容工作区对照正文和元数据

关键词：富内容工作区、对照正文、阅读堆栈、代码块、正文和堆栈、双栏阅读、content workspace、code block

```tsx
import { ContentWorkspace } from '@coffeehc/xui-react/layout';
import { CodeBlock, MetadataList } from '@coffeehc/xui-react/display';
import { Tabs } from '@coffeehc/xui-react/tabs';
```

将正文放在主区，相关元数据放入 inspector。Tabs 在同一份已读取的记录上切换正文与堆栈。需要保留列对齐时用 CodeBlock 的 wrap={false}。结构化日志可直接设置 detailLayout="workspace"。

[配置和用法](FOUNDATIONS_V5.md#富内容工作区) · [日志行详情示例](../examples/log-react/app.tsx) · [阅读与回焦用例](../tests/browser/content-workspace.spec.mjs) · [BROWSER-012](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 排列工具栏并设置局部密度

关键词：工具栏分组、局部密度、紧凑工具栏、可换行布局、网格布局、局部尺寸

```tsx
import { Stack, Grid, Toolbar, ControlSizeProvider } from '@coffeehc/xui-react/layout';
```

用 Stack 排列一行或一列，用 Grid 按容器宽度分列。Toolbar.Group 组织同组动作，Toolbar.controlSize 或 ControlSizeProvider.size 提供局部默认尺寸，实例可显式指定。

[布局与尺寸](FOUNDATIONS_V5.md#尺寸) · [即时和手动查询示例](../examples/foundations-v5-react/app.tsx) · [SHELL-016](ADOPTION_CHECKLIST.md#页面框架与具名-slot)

## 配置记录页主题

关键词：记录页主题、表格主题、选中行的编号、行操作样式、危险菜单项、详情标题、活动标签、record page theme

```tsx
import { ThemeScope, compileComponentTheme } from '@coffeehc/xui-react/layout';
```

按行选中状态配置主列的说明。行内操作和更多按钮用 tableActions 配方，收入菜单的危险动作用 menu.item 的 tone。在同一作用域内分别配置 Sheet、Dialog 标题和选中的 Tabs.Tab。

[部件与配置示例](FOUNDATIONS_V5.md#记录页主题) · [手动查询与行详情示例](../examples/query-page-react/app.tsx) · [BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 配置表单字段和局部主题

关键词：横排表单、字段部件、字段错误样式、局部主题、组件配方、选中条目样式、选中行的次要文字

```tsx
import { Field, FormLayout } from '@coffeehc/xui-react/forms';
import { ThemeScope, compileComponentTheme } from '@coffeehc/xui-react/layout';
import { Item } from '@coffeehc/xui-react/display';
```

Field.Root 关联标签、控件、帮助和错误。用 ThemeScope 限定配方范围，在 compileComponentTheme 中选择 component、part 和适用的尺寸或状态。由宿主把当前选中值传给 Item.selected，说明文字可单独匹配 selected。

[部件和配方](FOUNDATIONS_V5.md#组件配方) · [选择条目和编辑字段示例](../examples/foundations-v5-react/app.tsx) · [BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 编辑组合查询条件

关键词：组合查询条件、运算符、多值排除、范围条件、底部候选面板

```tsx
import { FilterBuilder, invalidFilterField } from '@coffeehc/xui-react/search-toolbar';
```

把字段、运算符和值放入草稿；手动提交时核验条件并映射到服务参数。[用法](FOUNDATIONS_V5.md#组合查询条件) · [查询示例](../examples/query-page-react/app.tsx) · [QUERY-010](ADOPTION_CHECKLIST.md#手动查询页逐项检查)

## 浏览大集合并批量操作

关键词：虚拟表格、行列虚拟化、屏外选择、批量操作栏

```tsx
import { VirtualTable, TableSelectionToolbar } from '@coffeehc/xui-react/data-table';
```

给已加载记录分配稳定键，按可视区渲染。批量操作按选中 ID 执行。[用法](FOUNDATIONS_V5.md#大集合与批量选择) · [采样表示例](../examples/data-table-react/virtual-records.tsx) · [SLOT-007](ADOPTION_CHECKLIST.md#每个页面和组件的-slot-矩阵)

## 高亮并复制代码

关键词：语法高亮、代码高亮、标记代码行、复制代码、复制源码、syntax highlighting

```tsx
import { CodeBlock } from '@coffeehc/xui-react/display';

<CodeBlock value={source} language="json" highlightLines={[2]} copy />
```

行号从 1 开始。复制按钮写入完整原文，保留缩进和末尾换行。其他语言可以传入 tokenizeLine。[代码用法](FOUNDATIONS_V5.md#公共会话组件与代码) · [会话示例](../examples/workspace-react/app.tsx) · [BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 在会话回合里展示工具调用摘要

关键词：工具调用摘要、折叠工具调用、会话工具状态、调用结果未知、会话输入、发送消息草稿、tool calls

```tsx
import { ChatMessage, ChatToolCalls, ChatComposer } from '@coffeehc/xui-react/chat';
```

按回合取宿主提供的调用记录，交给 ChatToolCalls 按条数直接展示或折叠。摘要列出各状态的数量，缺失的结果显示为未知。当前回合内展开明细，输入草稿仍保留在工作区。

[工作区用法](FOUNDATIONS_V5.md#公共会话组件与代码) · [会话示例](../examples/workspace-react/app.tsx) · [SHELL-017](ADOPTION_CHECKLIST.md#页面框架与具名-slot)

## 分步填写规则并核对草稿

关键词：步骤条、多步骤表单、卡片式单选、卡片式多选、选择卡片、数值滑块、区间滑块、双端滑块、stepper、slider

```tsx
import { Stepper } from '@coffeehc/xui-react/navigation';
import { SelectableCard } from '@coffeehc/xui-react/forms';
import { Slider } from '@coffeehc/xui-react/slider';
```

用 Stepper 标出当前步骤。带说明的选项用 SelectableCard，数值或区间用 Slider，一个端点对应一个可命名的 Thumb。各步由同一份页面草稿驱动，提交和返回由宿主处理。[组件用法](FOUNDATIONS_V5.md#步骤选项卡片与滑块) · [通知规则示例](../examples/foundations-v5-react/notification-rule.tsx) · [BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 浏览树形资源目录并查看负责人

关键词：目录树、资源树、文件树、树形列表、组织层级、头像组、负责人成员、成员溢出、状态点、快捷键提示、读屏文字、TreeList、AvatarGroup、StatusDot、Kbd、VisuallyHidden

```tsx
import { TreeList } from '@coffeehc/xui-react/tree-list';
import { AvatarGroup } from '@coffeehc/xui-react/avatar';
import { StatusDot } from '@coffeehc/xui-react/feedback';
import { Kbd, VisuallyHidden } from '@coffeehc/xui-react/display';
```

TreeList 接收稳定 ID、标签和子节点。页面把 selectedId、expandedIds 分别配给 onSelect 和 onExpandedChange，方向键移动不切换详情。AvatarGroup 接收成员 ID、名称和可选头像，maxVisible 之后的成员从溢出入口查看。StatusDot 可传 label，若旁边已有可见文字则省略。Kbd 接收 keys；VisuallyHidden 可承载动态播报。使用完整 style.css，或在 critical.css 后加载 collections.css；头像组的溢出浮层还需 floating.css。[资源目录示例](../examples/foundations-v5-react/resource-directory.tsx) · [浏览器用例](../tests/browser/resource-directory.spec.mjs) · [组件对照](ASTRYX_FOUNDATIONS.md#报表与资料工作台组件) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 组合动作与整卡导航

关键词：按钮组、动作按钮组、可点击卡片、整卡主动作、卡内次要按钮、ButtonGroup、ClickableCard

```tsx
import { ButtonGroup, ClickableCard } from '@coffeehc/xui-react/action-group';
```

用 ButtonGroup.Root 和 ButtonGroup.Button 组织同一组动作。方向键移动焦点，Tab 进出整组。ClickableCard 传 href 或 onAction 作为整卡主入口，次要链接或按钮放在 children。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 填写和提交日期时间范围

关键词：日期范围字段、起止日期、条件范围、时间字段、DateRangeInput、DateInput、TimeInput

```tsx
import { DateRangeInput, DateInput, TimeInput } from '@coffeehc/xui-react/date-fields';
```

DateInput 和 TimeInput 使用浏览器本地输入与选择器，按原生 onChange 读取值。DateRangeInput 分别指定 startName、endName，宿主以 {start,end} 接收日期或 null。部分范围和倒置范围阻止原生提交。可从日历选两端或清空。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 显示时间戳和历时

关键词：相对时间、时区时间、已用时间、Timestamp、Timer

```tsx
import { Timestamp, Timer } from '@coffeehc/xui-react/time-display';
```

时间使用 Date 或毫秒。Timestamp 用 locale 和 timeZone 显示绝对或相对时间。Timer 有 end 时固定，无 end 时更新。传入 now 可固定服务端和客户端的参考时刻。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 预览实体和按需查看帮助

关键词：悬停卡片、聚焦预览、帮助气泡、点击固定帮助、HoverCard、InfoTip

```tsx
import { HoverCard, InfoTip } from '@coffeehc/xui-react/preview';
```

HoverCard.Root 内放可聚焦的 Trigger 和 Content，可给 Trigger 提供正常链接。InfoTip 的 label 命名帮助按钮，内容放在 children。触屏点击切换帮助。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 预览附件和叠加媒体说明

关键词：资料预览、附件预览、图片预览、查看大图、缩略图、附件移除、灯箱、大图浏览、媒体比例、媒体覆盖层、Thumbnail、Lightbox、AspectRatio、Overlay

```tsx
import { Thumbnail, Lightbox, AspectRatio, Overlay } from '@coffeehc/xui-react/media-viewer';
```

Thumbnail 独立处理打开、移除入口。Lightbox.Root 配 Trigger 和 Content，传稳定的图片 ID 和 onValueChange，可用方向键切换、Escape 返回。AspectRatio 接受宽高比。在其内用 Overlay 设置 placement 或百分比坐标 point。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 拖动或用键盘调整面板

关键词：可调分栏、分割条、拖动面板、Resizable

```tsx
import { Resizable } from '@coffeehc/xui-react/panels';
```

通过 first、second 装入相邻区域，用 min、max 定义第一栏占可用宽度的百分比。支持指针拖动、方向键、Home 和 End，受控页面通过 value 与 onValueChange 保存宽度。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 在列表中收纳放不下的条目

关键词：通用列表、可交互列表、溢出收纳、容器宽度、OverflowList

```tsx
import { List, OverflowList } from '@coffeehc/xui-react/lists';
```

List.Root 和 Item 提供原生列表，行内主入口可选整行 Link 或 Action。OverflowList 传 items、itemKey、renderItem 与 renderOverflow，按容器及条目的实际宽度将剩余项交给页面。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 在正文目录和分栏顶栏间导航

关键词：页内目录、当前标题、顶栏菜单、多栏导航、Outline、TopNav

```tsx
import { Outline, TopNav } from '@coffeehc/xui-react/document-nav';
```

Outline 的 id 对应页面中的实际标题。正文在独立容器中滚动时传该 DOM 节点为 scrollRoot。TopNav 用 sections、columns 和 links 描述分组导航，原生链接保持可访问。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 在字段弹层里从树或网格选值

关键词：复杂选择字段、树选择、网格选择、选择弹层、ComplexSelector

```tsx
import { ComplexSelector } from '@coffeehc/xui-react/selector';
```

传入稳定 value、name 和 displayValue。弹层 children 回调可装入树或网格，select(id) 请求改值并回焦，close() 或 Escape 可取消。required 与 disabled 参与表单约束。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 拖动底部面板到停靠高度

关键词：底部面板、多段停靠、抽屉高度、BottomSheet

```tsx
import { BottomSheet } from '@coffeehc/xui-react/bottom-sheet';
```

Root 的 snapPoints 按从低到高传入，支持视口比例和 peer 支持的长度，用 snapPoint、onSnapPointChange 受控。Trigger 打开 Content，放入 Title 和 Close。拖动顶端把手或聚焦后按上下、Home、End 切换高度。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 呈现引文来源和选择标记

关键词：引用文字、行内来源、独立选择标记、引用来源、Blockquote、Citation、Indicator

```tsx
import { Blockquote, Citation, Indicator } from '@coffeehc/xui-react/reading';
```

引文用 Blockquote 的 attribution 标注出处。Citation 接收站内、页面内或 HTTP(S) 来源。Indicator 在宿主已有选中语义的控件中显示 check、checkbox 或 radio 标记，checked 支持 true、false 或 mixed。[报表工作台](../examples/foundations-v5-react/report-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)


## 逐级选择分类和穿梭分配人员

关键词：级联选择、分类路径、省市区、分类联动、穿梭框、左右移动、双栏选择、批量分配、Cascader、Transfer

```tsx
import { Cascader, Transfer } from '@coffeehc/xui-react/advanced-fields';
```

Cascader 的 value 是稳定 ID 路径。选父级会清掉后续层级，只有合法且未禁用的叶子 ID 进入 name 字段，required 校验时焦点回到最后一层。Transfer 按稳定 ID 在两栏间移动，搜索不会更改宿主持有的已选集合。禁用项和未知已选 ID 保留，每个已选 ID 以同名字段单独提交。[内容审核示例](../examples/foundations-v5-react/content-review.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 输入验证码评分和颜色

关键词：验证码、短信码、OTP、一次性密码、评分、星级、颜色选择、色板、OTPInput、Rating、ColorPicker

```tsx
import { OTPInput, Rating, ColorPicker } from '@coffeehc/xui-react/advanced-fields';
```

OTPInput 采用一个原生输入管理自动填充、粘贴和 FormData。length 为 1 至 12，required 时完整数字长度才可提交。Rating 的 value 为 0 到 max 的整数，0 表示未评分，方向键遵循原生单选行为。ColorPicker 的 value 与 swatches 使用六位十六进制颜色，主题仍由组件语义变量控制。[内容审核示例](../examples/foundations-v5-react/content-review.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 行内编辑和在正文提及人员

关键词：行内编辑、保存草稿、取消修改、提及、@人员、输入建议、EditableText、MentionsInput

```tsx
import { EditableText, MentionsInput } from '@coffeehc/xui-react/advanced-fields';
```

EditableText 显式保存或按 Enter 才通知宿主，Escape 取消草稿，结束后回到入口。MentionsInput 按光标前的 @ 查询候选，用方向键和 Enter 选择，保留 textarea 的 IME 输入。候选 ID 用于渲染身份，插入正文为 @label，持久化的人员关联由宿主提取或另存。[内容审核示例](../examples/foundations-v5-react/content-review.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 滑动展开操作和移动分页导航

关键词：左滑操作、滑动删除、滑动展开、移动导航、底部导航、横向分页、滚动吸附、SwipeActions、SnapPaging、MobileNav

```tsx
import { SwipeActions, SnapPaging, MobileNav } from '@coffeehc/xui-react/mobile-navigation';
```

SwipeActions 用滑动或具名按钮展开动作，点击动作才执行回调。SnapPaging 以 0 开始的 value 指定当前页，原生横向滚动、方向键和上下页按钮同步索引，非当前页的控件退出键盘路径。MobileNav 按宿主 value 给真实 href 链接标记 aria-current。[内容审核示例](../examples/foundations-v5-react/content-review.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 吸附工具区和控制长列表滚动

关键词：吸附、固定工具栏、返回顶部、无限滚动、加载下一页、失败重试、虚拟列表、长列表、Affix、BackToTop、InfiniteScroll、VirtualList

```tsx
import { Affix, BackToTop, InfiniteScroll, VirtualList } from '@coffeehc/xui-react/collection-tools';
```

Affix 的 offset 与 BackToTop 的 threshold 单位为 CSS 像素，BackToTop 可指定 scrollRef。InfiniteScroll 调用宿主 loadMore，宿主追加 children 和更新 hasMore，组件串行化请求并保留显式加载或重试入口。VirtualList 使用固定 height、itemHeight 和稳定 itemKey，行内容需适配声明的高度，保留窗口外仍存在的焦点行。增量数据和请求上下文仍归宿主。[内容审核示例](../examples/foundations-v5-react/content-review.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 呈现时间线评论审核结果和附件

关键词：时间线、评论、审核记录、结果页、完成状态、附件卡片、文件下载、上传进度、Timeline、Comment、Result、FileCard

```tsx
import { Timeline, Comment, Result, FileCard } from '@coffeehc/xui-react/content-display';
```

Timeline 按记录顺序显示事件，Comment 用作者、时间、正文和操作构成 article。Result 用于持久结果区域。FileCard 的 size 单位为字节，status 为 ready、uploading 或 error，progress 为 0 至 100。href 与移除回调由宿主提供，只有 ready 状态提供下载链接。[内容审核示例](../examples/foundations-v5-react/content-review.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 高亮匹配词和展开长文

关键词：关键词高亮、搜索命中、高亮正文、展开全文、收起长文、分隔线、资料分组、Highlight、ExpandableText、Divider

```tsx
import { Highlight, ExpandableText, Divider } from '@coffeehc/xui-react/content-display';
```

Highlight 将 query 当作字面字符串，支持多个词。ExpandableText 以 Unicode 码点计数 limit，展开后保留完整正文和同一按钮。Divider 使用水平或垂直语义分隔线，可显示分组 label。[内容审核示例](../examples/foundations-v5-react/content-review.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 渲染 Markdown 正文和资料表格

关键词：Markdown、CommonMark、GFM、富文本正文、任务列表、代码围栏、正文表格

```tsx
import { Markdown } from '@coffeehc/xui-react/markdown';
```

将正文传入 value，支持 CommonMark 和 GFM。表格使用 TableContainer 与 Table 的滚动和皮肤，代码围栏使用 CodeBlock。默认安全 URL 处理和原始 HTML 转义由标准解析链负责。样式采用 style.css，或 critical.css 加 extended-foundations.css。Markdown 是正文呈现入口，编辑由宿主输入器负责。[内容审核示例](../examples/foundations-v5-react/content-review.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)


## 创建自由标签和选择多个树形叶子

关键词：自由标签、输入创建标签、逗号建标签、树形多选、部门多选、频道多选、父子联动、半选、TagInput、TreeMultiSelect

```tsx
import { TagInput, TreeMultiSelect } from '@coffeehc/xui-react/creation-fields';
```

TagInput 将草稿按 Enter、逗号或添加按钮创建为完整标签，自动去掉首尾空白并去重，空草稿 Backspace 移除最后一项，IME 组合期间保留 Enter。TreeMultiSelect 的 options 为稳定 ID 树，value 为叶子 ID 数组。父级勾选只更改可编辑叶子，完成后回焦。两个组件按 name 提交重复表单字段。[素材发布](../examples/foundations-v5-react/asset-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 编辑跨日时长和显示截止倒计时

关键词：时长输入、持续时间、小时分钟秒、跨日时长、发布倒计时、截止时间、到期回调、DurationInput、Countdown

```tsx
import { DurationInput } from '@coffeehc/xui-react/creation-fields';
import { Countdown } from '@coffeehc/xui-react/time-display';
```

DurationInput 的 value 为非负整数总秒数或 null，小时可超过 24，分钟与秒在 0 至 59。三段完整填写时才提交总秒数，部分草稿保留供修正并阻止原生提交。Countdown 的 until 是 Date 或毫秒，now 可固定时钟，到期归零、回调一次并停止计时器。真实发布时间与服务端期限由宿主决定。[素材发布](../examples/foundations-v5-react/asset-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 排序列表展示瀑布流并引导用户

关键词：列表排序、拖放排序、上移下移、瀑布流、分步引导、新手引导、目标高亮、SortableList、Masonry、Tour

```tsx
import { SortableList, Masonry, Tour } from '@coffeehc/xui-react/arrange';
```

SortableList 用 itemKey 区分记录，onValueChange 接收新顺序，拖放与具名移动按钮共用同一更新。Masonry 根据 minItemWidth 分列，DOM 顺序保留。Tour 使用受控 open、index 和稳定步骤 ID，target 函数解析宿主实际节点，finalFocus 指定关闭回焦入口。目标缺失时可继续下一步。[素材发布](../examples/foundations-v5-react/asset-workbench.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 对比裁剪图片和采集签名

关键词：图片对比、前后对比、裁剪、导出PNG、裁剪区域、手写签名、键盘签名、撤销笔画、ImageCompare、ImageCropper、SignaturePad

```tsx
import { ImageCompare, ImageCropper, SignaturePad } from '@coffeehc/xui-react/creative-media';
import type { CropRect, SignatureStroke } from '@coffeehc/xui-react/creative-media';
```

ImageCompare 通过 0 至 100 的 value 控制 before 图片的显示比例。ImageCropper 的 x、y、width、height 使用原图归一化坐标，onExport 接收真实 PNG Blob，跨域来源需允许 canvas 读取。SignaturePad 的 value 为归一化笔画数组，Enter 开始或完成键盘笔画，方向键移动，Escape 取消当前笔画，指针支持鼠标与触屏。宿主保存模型或转换为所需图像。[素材发布](../examples/foundations-v5-react/asset-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 播放音视频素材和展开文字稿

关键词：音频播放、视频播放、字幕、文字稿、素材预览、媒体错误、AudioPlayer、VideoPlayer

```tsx
import { AudioPlayer, VideoPlayer } from '@coffeehc/xui-react/creative-media';
```

传入必需的 src、label，按原生媒体 props 接入播放事件、poster、字幕 track 和 ref。transcript 提供可展开文字稿。组件按当前来源展示失败，src 切换后隔离旧反馈。播放与解码交给浏览器，上传、转码和权限归宿主。[素材发布](../examples/foundations-v5-react/asset-workbench.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)


## 动态增删表单行和编辑键值配置

关键词：动态表单、重复表单、增加一行、删除一行、最少行数、键值编辑、请求头、环境变量、重复键、FormRepeater、KeyValueEditor

```tsx
import { FormRepeater } from '@coffeehc/xui-react/form-repeater';
import { KeyValueEditor } from '@coffeehc/xui-react/key-value-editor';
```

FormRepeater 使用 items、itemKey、renderItem，宿主在 onAdd、onRemove 更新集合，min/max 约束行数。KeyValueEditor 使用 {id,key,value} 行数组，createId 由宿主生成行身份，空键与去掉首尾空白后的重复键阻止提交，name 提交完整行数组 JSON。[配置发布](../examples/foundations-v5-react/config-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 编辑 JSON 并比较配置原文

关键词：JSON、JSON编辑、配置编辑、配置原文、JSON格式化、无效草稿、应用配置、差异、差异对比、文本差异、代码差异、行号、JsonEditor、DiffViewer

```tsx
import { JsonEditor } from '@coffeehc/xui-react/json-editor';
import { DiffViewer } from '@coffeehc/xui-react/diff-viewer';
```

JsonEditor 的 value 为受控原文，解析错误保留草稿并阻止原生提交，onApply 在显式应用时接收 JavaScript JSON 解析值，name 提交原文。DiffViewer 接收 before、after、label，默认保留空白与末尾换行差异，前后行号和符号共同表达增删。[配置发布](../examples/foundations-v5-react/config-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 本地生成二维码和条形码

关键词：二维码、条码、条形码、扫码、发布单号、CODE128、编码图片、离线编码、QRCode、Barcode

```tsx
import { QRCode } from '@coffeehc/xui-react/qr-code';
import { Barcode } from '@coffeehc/xui-react/barcode';
```

value 为非空数据，label 提供图片名称。QRCode 可配置 L/M/Q/H 纠错等级，默认 M。Barcode 使用 CODE128，接收 ASCII，displayValue 控制原文显示。图片在本地生成，黑白信号与静区独立于主题，长条码保留像素分辨率并在自身区域横向滚动。[配置发布](../examples/foundations-v5-react/config-workbench.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 看板移列和集中处理消息

关键词：看板、任务移列、拖放移列、未分类任务、禁用目标列、消息中心、未读消息、标为已读、Kanban、NotificationCenter

```tsx
import { Kanban } from '@coffeehc/xui-react/kanban';
import { NotificationCenter } from '@coffeehc/xui-react/notification-center';
```

Kanban 的 columns、items 与 getColumnId 定义视图，onMove 交给宿主更新；未知列记录保留，原生选择器提供键盘与触屏操作路径。NotificationCenter 的 items 保留消息身份与 read 事实，onRead、onMarkAllRead 由宿主处理，feedback 呈现所属消息区的失败状态，关闭后回到消息入口。[配置发布](../examples/foundations-v5-react/config-workbench.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 配置紧凑查询、记录编辑与异步候选

关键词：标签操作、标签宽度、字段对齐、局部布局、富内容下拉、只读枚举、异步候选、服务端筛选、候选反馈、配置深度、FormLayout、Field、SimpleSelect、Tokenizer

```tsx
import { Field, FormLayout, SimpleSelect } from '@coffeehc/xui-react/forms';
import { Tokenizer } from '@coffeehc/xui-react/tokenizer';
```

用 FormLayout 设默认标签布局，Field 局部覆盖，labelActions 放独立操作。SimpleSelect 的 renderOption/renderValue 保留原生值，readOnly 保留表单值。Tokenizer 的 searchValue/open 与反馈由宿主按请求事实更新，filterOption=null 接受已过滤候选。高级键值与 JSON 编辑复用只读、文案、数量和格式配置。[记录工作台](../examples/foundations-v5-react/form-workbench.tsx) · [完整配置](FOUNDATIONS_V5.md#表单与选择器配置深度) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 配置表格列、分页选择、列表与菜单

关键词：表格列配置、列显隐、列顺序、列对齐、截断、受控排序、跨页选择、当前页全选、批量部分失败、列表状态、菜单说明、快捷键提示、勾选菜单、单选菜单、DataTable、List、Menu、TableActions

```tsx
import { DataTable, TableSelectionToolbar } from '@coffeehc/xui-react/data-table';
import { List } from '@coffeehc/xui-react/lists';
import { Menu } from '@coffeehc/xui-react/menu';
import { TableActions } from '@coffeehc/xui-react/table';
```

DataTable 用 columnOrder/columnVisibility 控制列，用 sorting 接收排序事实，用 selection 接收显式 ID 集合。当前页全选跳过不可选行，保留分页外身份；TableSelectionToolbar 只组合操作，部分成功及失败重试由宿主处理。List 配合 Item 呈现相同记录；Menu.View 用 checkbox/radio-group 表达显示偏好，description/shortcut 分别提供说明和提示。TableActions 收纳行操作，详情关闭经原解析器回焦。[完整配置](FOUNDATIONS_V5.md#表格列表与菜单配置深度) · [同一记录工作台](../examples/foundations-v5-react/record-collection.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 配置工作日范围、纵向分栏与组件部件主题

关键词：工作日、周起始、禁用日期、纵向分栏、分栏步长、日历部件、树节点主题、上传主题、计划配置、DateRangeInput、Resizable

```tsx
import { DateRangeInput } from '@coffeehc/xui-react/date-fields';
import { Resizable } from '@coffeehc/xui-react/panels';
import { ThemeScope, compileComponentTheme } from '@coffeehc/xui-react/layout';
```

DateRangeInput 的 isDateDisabled 与 min/max 合并，同时保护原生输入和 Calendar 端点；labels、fieldProps 与 renderDay 只改变呈现。Resizable 按排列方向处理键盘与指针，受控比例由宿主确认，禁用或离场释放手势。Calendar、DateRangeInput、TreeList、Upload、Resizable 的具名部件使用同一主题配方，状态读取真实节点事实。[完整配置](FOUNDATIONS_V5.md#日期范围分栏与常用组件主题) · [计划工作台](../examples/foundations-v5-react/plan-workbench.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)


## 配置富选项、通知偏好与数值范围

关键词：复选框、单选框、开关、选项说明、富标签、只读必填、选项排列、半选主题、数值单位、滑块尺寸、CheckboxGroup、NumberInput、Slider

```tsx
import { Checkbox, Radio, Switch, SelectableCard } from '@coffeehc/xui-react/forms';
import { CheckboxGroup, RadioGroup } from '@coffeehc/xui-react/choice-group';
import { NumberInput } from '@coffeehc/xui-react/text-inputs';
import { Slider } from '@coffeehc/xui-react/slider';
```

用 description 关联说明、用 renderLabel/renderDescription 呈现选项，以稳定 key 提交。选项组明确排列、尺寸与必填文案；NumberInput 的 prefix/suffix 呈现单位，同一宿主值可接 Slider。原生选择状态驱动部件主题，主题与尺寸变化保留输入身份。[配置合同](FOUNDATIONS_V5.md#基础选项与数值配置) · [计划执行偏好](../examples/foundations-v5-react/plan-preferences.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)


## 配置反馈状态、多步骤与手动分页

关键词：反馈部件、错误重试、空状态、不确定进度、步骤说明、步骤图标、步骤状态、步骤导航、页码省略、跳页、分页摘要、Stepper、Pagination

```tsx
import { Alert, LoadingState, EmptyState, ErrorState, Progress } from '@coffeehc/xui-react/feedback';
import { Stepper, Pagination } from '@coffeehc/xui-react/navigation';
import { Result } from '@coffeehc/xui-react/content-display';
```

反馈槽保留所属内容、动作与局部尺寸，重试由宿主控制。Stepper.status 不从 current 推断，只有 onStepChange 开放导航；Pagination.showPages 提供有界页码，showJumper 手动提交请求，草稿不影响外层表单。主题更新不触发读取。[完整配置](FOUNDATIONS_V5.md#反馈步骤与分页配置) · [批次审核工作台](../examples/foundations-v5-react/workflow-workbench.tsx) · [BROWSER-002](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 配置记录导航浮层与高级字段

关键词：导航主题、面包屑尺寸、折叠部件、目录当前位置、顶栏弹层、浮层主题、只读验证码、必填评分、标签确认、时长确认、只读树多选

~~~tsx
import {Disclosure, Breadcrumbs} from '@coffeehc/xui-react/navigation';
import {Outline, TopNav} from '@coffeehc/xui-react/document-nav';
import {Popover} from '@coffeehc/xui-react/popover';
import {Tooltip} from '@coffeehc/xui-react/tooltip';
import {HoverCard, InfoTip} from '@coffeehc/xui-react/preview';
import {Cascader, Transfer, ColorPicker, Rating, OTPInput, EditableText, MentionsInput} from '@coffeehc/xui-react/advanced-fields';
import {TagInput, DurationInput, TreeMultiSelect} from '@coffeehc/xui-react/creation-fields';
import {DateTimePicker} from '@coffeehc/xui-react/date-time';
~~~

统一传 controlSize 或最近 ControlSizeProvider。浮层的 Content 接 positionerProps/portalProps，沿声明位置继承 ThemeScope。高级字段以 readOnly 保留提交，disabled 排除提交；required 检查有效确认值。TagInput 不因宿主拒绝而清空草稿；DurationInput 的未确认值阻止表单提交。[配置契约](FOUNDATIONS_V5.md#导航浮层与高级字段配置) · [同一记录](../examples/foundations-v5-react/advanced-record-settings.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 配置复核分配选择器和常用组合

关键词：Select弹层主题、联想候选高亮、分组候选内容、命令只读、组合选择器必填、头像尺寸、卡片标题、卡片集合主题、折叠面板尺寸、切换组、Toast局部主题

~~~tsx
import {Select} from '@coffeehc/xui-react/select';
import {Combobox} from '@coffeehc/xui-react/combobox';
import {GroupedCombobox} from '@coffeehc/xui-react/grouped-combobox';
import {CommandPicker} from '@coffeehc/xui-react/command';
import {ComplexSelector} from '@coffeehc/xui-react/selector';
import {Accordion} from '@coffeehc/xui-react/accordion';
import {ToggleGroup} from '@coffeehc/xui-react/toggle-group';
import {Avatar,AvatarGroup} from '@coffeehc/xui-react/avatar';
import {Card} from '@coffeehc/xui-react/display';
import {CardGroup} from '@coffeehc/xui-react/card-group';
import {ScrollArea} from '@coffeehc/xui-react/scroll-area';
import {Toast} from '@coffeehc/xui-react/toast';
~~~

Root/controlSize 接到局部作用域，浮层沿声明位置投影主题。候选内容回调保留原 ID 与可访问名称，控件只提出选择请求。Avatar 的 size 显式优先；Card 的 title 保留规范名称，renderTitle 只改内容。Toast 继续使用已有队列 Provider 和 View，主题切换不重建通知或占用页面布局。[配置契约](FOUNDATIONS_V5.md#选择器与常用组合配置) · [同一记录分配](../examples/foundations-v5-react/record-assignment.tsx) · [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)

## 配置内容、媒体与任务组件

关键词：基础组件配置、内容主题、媒体主题、任务队列主题、看板主题、通知主题、只读签名、只读排序、只读滑动、移动分页、根属性、rootProps、配置覆盖、基础组件覆盖

```tsx
import {ThemeScope,ControlSizeProvider,compileComponentTheme} from '@coffeehc/xui-react/layout';
import {Kanban,NotificationCenter} from '@coffeehc/xui-react/work-queue';
import {ImageCropper,SignaturePad} from '@coffeehc/xui-react/creative-media';
```

使用具名部件配置内容、媒体、动态表单与任务组件；复合呈现的 `rootProps` 只负责根部件外观，值、行身份、回调和表单归属继续由原接口负责。用 `readOnly` 阻止编辑意图，保留查看与现有确认值；样式或尺寸切换不重建宿主记录。[配置说明](FOUNDATIONS_V5.md#内容媒体与任务组件配置收尾) · [全部公共入口归属](FOUNDATION_COVERAGE.md) · [交互边界验收](../tests/browser/completion-configuration.spec.mjs)

正式示例可访问 `?review&presentation`、`?assets&presentation`、`?report&presentation`，在同一工作台切换主题和尺寸。[内容审核](../examples/foundations-v5-react/content-review.tsx) · [素材发布](../examples/foundations-v5-react/asset-workbench.tsx) · [经营报表](../examples/foundations-v5-react/report-workbench.tsx)

本任务复验 [BROWSER-002、BROWSER-011](ADOPTION_CHECKLIST.md#逐项浏览器验收矩阵)，并按上述交互边界用例检查只读、宿主拒绝和 Portal 回焦。

## 用 D3 图表分析记录并查看原始数据

关键词：D3、图表、混合图、面积图、点图、环图、散点图、蜡烛图、OHLC、Chart、AreaChart、DotChart、DonutChart、ScatterChart、CandlestickChart

```tsx
import { Chart, AreaChart, DotChart, DonutChart, ScatterChart, CandlestickChart } from '@coffeehc/xui-react/chart';
```

分类图按稳定 category/series id 对齐，null 表示缺失；Chart 的 mark 决定线、柱、面积或点，共用同一比例尺。数值 X/Y 使用 ScatterChart，真实开高低收使用 CandlestickChart。数据、单位、时区由宿主提供。数据表开关可受控，主题选择 chart parts，不复制 SVG 计算。[图表合同](COMPONENTS.md#图表专项与共享比例尺) · [记录分析示例](../examples/foundations-v5-react/visualization-workbench.tsx) · [SPECIALTY-001](ADOPTION_CHECKLIST.md#web-专项验收)

## 编辑富文本并保存结构化正文

关键词：富文本编辑、RichTextEditor、RichTextView、Lexical、富文本文档、正文格式、Markdown导入、Markdown导出

```tsx
import { RichTextEditor, RichTextView, markdownToRichTextState, richTextStateToMarkdown } from '@coffeehc/xui-react/richtext';
```

宿主持有确认 JSON、草稿和保存结果，编辑器使用一个 Lexical 状态。保存失败保留草稿；只读阅读与格式化工具栏共用节点契约。需要服务端转换时改从 richtext-markdown 导入纯 headless helpers。显式安装该产物的 Lexical 可选 peer，使用 richtext.css。[编辑合同](COMPONENTS.md#富文本与代码编辑专项) · [正文示例](../examples/foundations-v5-react/writing-workbench.tsx) · [SPECIALTY-002](ADOPTION_CHECKLIST.md#web-专项验收)

## 编辑代码并接入语言扩展

关键词：CodeEditor、CodeMirror、代码编辑、代码补全、语法高亮、代码撤销

```tsx
import { CodeEditor } from '@coffeehc/xui-react/code-editor';
```

value 为宿主确认文本，extensions 接受标准 CodeMirror 扩展。宿主安装可选引擎与需要的语言包；默认 Tab 离开，显式缩进时 Escape 解除。原生表单提交确认值，宿主 reset 更新 value。[编辑合同](COMPONENTS.md#富文本与代码编辑专项) · [协作诊断示例](../examples/foundations-v5-react/lab-workbench.tsx) · [SPECIALTY-003](ADOPTION_CHECKLIST.md#web-专项验收)

## 组合评论线程、表情、日程与流式日志

关键词：Comments、CommentThread、CommentComposer、EmojiPicker、Schedule、LogStream、评论线程、选择表情、月日程、周日程、日志跟随

```tsx
import { Comments, CommentThread, CommentComposer, EmojiPicker, Schedule, LogStream } from '@coffeehc/xui-react/lab';
```

评论与反应只发意图，宿主确认后更新计数和清空草稿；只读约束传给 composer。表情使用候选原身份。Schedule 使用民用日期和不含结束日，时区格式归宿主。LogStream 用有界虚拟窗口与可暂停跟随，不替代业务日志查询服务。[Lab 合同](COMPONENTS.md#web-lab-专项) · [协作诊断示例](../examples/foundations-v5-react/lab-workbench.tsx) · [SPECIALTY-004](ADOPTION_CHECKLIST.md#web-专项验收)
