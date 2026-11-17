# 5.0 Web 专项

范围为 Charts、RichText、Lab；Native 按 2026-11-17 用户指令不做，不新增平台工程或原生契约。维持 5.0.0，沿用现有三包与细入口，专项编辑引擎使用可选 peer，普通 Button、基础页与 runtime 不依赖编辑引擎。实施与验收在现有 5.0 分支完成后合入 main。

## 职责与复用

- Charts 以 D3 为计算核心，比例尺、曲线、面积、弧与 OHLC/数值坐标由同一计算层提供；React 拥有 DOM、检查状态、键盘与焦点。保留原 LineChart/BarChart/PieChart，增加混合、面积、点、环、散点与蜡烛图；接通主题部件、格式化、图例/轴和受控数据显示开关。数据、单位、时区与业务选择仍归宿主，不虚构缺失数据。
- RichText 使用 Lexical 的一个 editor/state；提供编辑、只读阅读、可替换工具栏、nodes/plugins 扩展和 Markdown 序列化。与普通 Markdown 展示分开。只读、禁用、表单提交、IME、历史和宿主确认都围绕同一 editor 验证，拒绝用 textarea 或 document.execCommand 冒充富文本引擎。
- Lab 是可单独导入的 Web 能力目录。本次补齐 CodeEditor、EmojiPicker、CommentComposer/CommentThread/Comments、Schedule、LogStream。编辑器使用 CodeMirror，其余复用现有 Field、Input、Button、Comment、Calendar、VirtualList 等部件；已有 Transfer、Tour、DiffViewer、Chat、MetricCard 与移动导航继续使用原实现，不另造同用途副本。

## 接入与验收边界

新增专项入口必须进入公开 API/任务索引和正式消费者。重型 peer 由使用专项的宿主显式安装，不从基础根入口导入；验证 Button 和基础页的编译依赖图没有 Lexical/CodeMirror。专项样式单独导入，使用现有语义及组件 Token，新增 Token 写入唯一中央契约。

各专项分别验证数据/文档身份、原生表单、未知/缺失值、宿主拒绝、只读/禁用、错误后恢复、键盘/IME、Portal、窄屏/主题与卸载。核心算法和静态契约使用本地合成样本；浏览器使用正式 dist 与独立打包消费者。第三方集成、真实协同后端、平台工程或高密度 WebGL/3D 可视化不由本轮基础专项的通过结论推导。

## 对照来源

- [Astryx Charts](https://github.com/meta/astryx/tree/main/packages/charts)：共享比例尺的声明式标记模型。
- [Astryx RichText](https://github.com/meta/astryx/tree/main/packages/richtext)：Lexical editor/view 与标准扩展边界。
- [Astryx Lab](https://github.com/meta/astryx/tree/main/packages/lab)：实验能力按独立入口试用与验证。
- [Lexical 状态与所有权](https://lexical.dev/docs/concepts/editor-state)、[React 扩展与插件](https://lexical.dev/docs/react/plugins)。

本轮验收已完成，正式产物身份、测试、包体和实际限制见 [验证记录](VALIDATION.md#web-专项chartsrichtext-与-lab2026-11-17)。
