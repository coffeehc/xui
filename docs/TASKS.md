# 按任务查组件和用法

从要完成的操作或已知组件名查找。每项给出公开导入、接线要点，以及同一版本的用法、示例和验收项。组合任务可以命中多项。

在 xui 仓库根运行 `node .agents/skills/adopt-xui/scripts/find-task.mjs "手动查询列表和行详情"`。省略查询词可列出任务。消费固定版本时，传入 `--archive <归档目录>/source/xui-source.tar` 读取该提交的索引，结果中的链接相对于该版本的 `docs/TASKS.md`。

## 手动查询列表

关键词：手动查询、手动提交、点击查询、点查询、提交查询、提交筛选、手动筛选、查询按钮、查询列表、草稿条件、manual query

```tsx
import { QueryForm, QueryField } from '@coffeehc/xui-react/search-toolbar';
import { DataTable } from '@coffeehc/xui-react/data-table';
```

在 `pageToolbar` 放一个 `QueryForm`，字段放入 `fields`，提交按钮放入 `actions`。编辑或重置只更新草稿，提交时才读取。用已提交条件驱动结果表、刷新和分页。

[查询页用法](ADOPTION.md#手动查询页接入4220) · [查询表示例](../examples/query-page-react/app.tsx) · [QUERY-001、QUERY-010、QUERY-020](ADOPTION_CHECKLIST.md#手动查询页逐项检查)

## 打开表格行详情并返回原行

关键词：行详情、查看详情、看详情、查看明细、打开详情、记录详情、结果详情、详情抽屉、回到原行、返回原行、回焦、焦点返回、row detail、row details

```tsx
import { DataTable } from '@coffeehc/xui-react/data-table';
import { Button } from '@coffeehc/xui-react/button';
import { Sheet } from '@coffeehc/xui-react/sheet';
```

在列的 `cell` 中用按钮打开当前记录，保存该按钮的引用。宿主控制选中的记录和 `Sheet.Root` 的开关，`Sheet.Content.finalFocus` 指回打开详情的按钮。关闭后可从原行继续键盘操作。

[Sheet 用法](COMPONENTS.md#弹层与工具栏) · [结果行与详情示例](../examples/query-page-react/app.tsx) · [OVERLAY-004](ADOPTION_CHECKLIST.md#表单数据表格和弹层) · [关闭后回焦用例](../tests/browser/query-page.spec.mjs)

## 输入时即时筛选列表

关键词：即时筛选、实时筛选、边输边筛、边输入边筛选、搜索工具栏、即时搜索、live filter

```tsx
import { SearchToolbar } from '@coffeehc/xui-react/search-toolbar';
```

把输入控件放入 `search`，常用操作放入 `actions`，更多条件放入 `advanced`。宿主用字段变化更新筛选；页面与结果表共用一处工具栏。

[SearchToolbar 用法](COMPONENTS.md#searchtoolbar) · [工具栏示例](../examples/search-toolbar-react/app.tsx) · [TOOLBAR-001、TOOLBAR-004](ADOPTION_CHECKLIST.md#页面标题工具栏与卡片)

## 用卡片展示和刷新记录集合

关键词：卡片列表、卡片集合、卡片网格、卡片刷新、card grid

```tsx
import { CardGroup } from '@coffeehc/xui-react/card-group';
```

通过 `rowKey` 提供稳定记录标识，用 `renderCard` 返回每张卡的内容和操作。同范围刷新时保留已有卡片，宿主负责数据读取和分页。

[CardGroup 用法](COMPONENTS.md#cardgroup) · [卡片集合示例](../examples/card-group-react/app.tsx) · [CGROUP-001、CGROUP-004](ADOPTION_CHECKLIST.md#卡片集合逐项检查)

## 配置业务日志列表的展示列

关键词：业务日志、审计事件列表、日志列、日志格式化、business log

```tsx
import { BusinessLogExplorer } from '@coffeehc/xui-react/business-log';
```

在 `list` 中配置展示列、顺序和格式化。沿用现有 Controller 的筛选、详情与分页，让展示格式独立于原始记录。

[业务日志列用法](COMPONENTS.md#业务日志列定义与查询-slot4234) · [业务日志示例](../examples/business-log-react/app.tsx) · [BIZ-LIST-001、BIZ-LIST-002](ADOPTION_CHECKLIST.md#业务日志列表展示逐项检查)
