# xUI 5.0.0 定版

5.0.0 冻结本轮 Web 基础组件、公开参数、主题部件和任务索引。theme、runtime、React 三包统一版本，使用 `v5.0.0` 标签、完整提交 SHA、sourceGeneration 和归档 SHA256 共同标识正式基线。开发期同包号的快照以 SHA 区分，不替代正式标签对应的产物。

本次按用户要求仅在本地 main 定版并建立本地标签、正式归档，暂不推送，也不发布 npm。下述 CI 是已配置的工作流，尚未执行本次 GitHub 远端验收；实际执行证据以本地验证记录与归档为准。

## 范围

- 基础组件与布局、字段、表格、行操作、菜单、详情弹层、标签页、内容、媒体、集合和任务组件的配置已经接通。逐项来源与主题覆盖由 [公开覆盖表](FOUNDATION_COVERAGE.md) 校验，公开导入见 [PUBLIC_API](PUBLIC_API.md)。
- 图表以 D3 为核心，提供混合、折线、柱、面积、分类点、饼、环、散点与 OHLC。RichText 使用 Lexical，CodeEditor 使用 CodeMirror；Lab 提供表情、评论、民用日期日程和虚拟日志流。具体扩展与验证边界见 [Web 专项](SPECIALTIES_V5.md)。
- 专项通过独立入口与可选 peer 按需使用。普通根入口、Button、窄服务和基础页首屏不引入编辑引擎。完整样式与 critical/可选样式的边界维持。
- Native 不在本次范围。高密度 GL/3D、协同后端、小时排班/循环规则，以及消费产品的真实服务验收由对应需求另行定义。

## 采用约定

1. 固定标签对应的完整 SHA，使用同一正式归档中的三包、DESIGN、API 清单及消费者证据，核对 manifest、SHA256SUMS 与 sourceGeneration。
2. 不安装开发期同号的旧缓存，不用源码 alias；React、ReactDOM、Base UI 与 runtime 保持宿主单实例。RichText/CodeEditor 显式安装该归档 manifest 声明的可选 peer，语言包按实际需要安装。
3. 按 [adopt-xui 任务索引](TASKS.md) 与 [接入清单](ADOPTION_CHECKLIST.md) 选择本项目实际使用的合同；库示例通过不等于消费产品已经升级、部署或完成后端验收。

## 冻结后的维护

正式 5.0.0 标签和归档不移动、不覆盖。兼容修复使用后续 5.0.x；新增能力按后续版本单独定义，不继续往 5.0.0 产物填充功能。每次维护记录实际合同变化与验证范围，三包同步版本。

## 验收与归档

最终验证结果、构建身份与限制以 [验证记录](VALIDATION.md) 为准。CI 包含 build/Token/type/unit/正式消费者、watch/冷启动/完整 Chromium 浏览器套件和三引擎基础/专项矩阵。真正浏览器缩放使用 Chrome 专属用例，Firefox/WebKit 保留实际引擎的窄屏与文字放大检查。

正式归档只使用 `pnpm archive`，归档验证只用 `pnpm archive:verify <目录>`。源码与包声明直接在内存读取 tar，校验不会另建源码工作副本；消费者已测 tarball 与当前 dist 逐字节一致后才生成正式目录。详细格式见 [归档合同](ADOPTION.md#正式归档的唯一入口)。
