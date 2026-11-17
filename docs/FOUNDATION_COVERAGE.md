# 公共基础出口覆盖清单

此表逐项核对 所有 manifest 公开 React 入口导出的运行时大写值（根入口与专项入口按同一符号去重），纯类型出口不列入。校验器按当前公开入口与 `foundation.tsx` 注册表实时比对名称、来源模块和 family；新增、缺失、重复出口及不存在的 family 会使文档检查失败。

“主题直连”表示出口直接使用一个登记 family；“组合覆盖”列出实际复用的 family 与用途；“服务/上下文”及“结构/实用”明确没有独立皮肤；“后置专项”不会计作普通基础组件覆盖。

专项通过细入口提供；RichText 与 CodeEditor 不进入根入口，避免普通组件消费时解析可选编辑引擎。Native 不在本轮范围内；NativeSelect 仍是 Web 原生选择控件。图表现在使用 chart family，与其他主题直连组件同样登记，不再标为后置专项。

| 运行时出口 | 来源模块 | 覆盖分类 | 主题 family | 覆盖依据 |
| --- | --- | --- | --- | --- |
| `Chart` | `packages/ui-react/src/chart.tsx` | 主题直连 | `chart` | 使用登记的 chart 部件；宿主确认数据，专项入口按需导入。 |
| `AreaChart` | `packages/ui-react/src/chart.tsx` | 主题直连 | `chart` | 使用登记的 chart 部件；宿主确认数据，专项入口按需导入。 |
| `DotChart` | `packages/ui-react/src/chart.tsx` | 主题直连 | `chart` | 使用登记的 chart 部件；宿主确认数据，专项入口按需导入。 |
| `DonutChart` | `packages/ui-react/src/chart.tsx` | 主题直连 | `chart` | 使用登记的 chart 部件；宿主确认数据，专项入口按需导入。 |
| `ScatterChart` | `packages/ui-react/src/chart-numeric.tsx` | 主题直连 | `chart` | 使用登记的 chart 部件；宿主确认数据，专项入口按需导入。 |
| `CandlestickChart` | `packages/ui-react/src/chart-numeric.tsx` | 主题直连 | `chart` | 使用登记的 chart 部件；宿主确认数据，专项入口按需导入。 |
| `RichTextEditor` | `packages/ui-react/src/richtext.tsx` | 主题直连 | `richText` | 使用登记的 richText 部件；宿主确认数据，专项入口按需导入。 |
| `RichTextEditorToolbar` | `packages/ui-react/src/richtext.tsx` | 主题直连 | `richText` | 使用登记的 richText 部件；宿主确认数据，专项入口按需导入。 |
| `RichTextView` | `packages/ui-react/src/richtext-view.tsx` | 主题直连 | `richText` | 使用登记的 richText 部件；宿主确认数据，专项入口按需导入。 |
| `CodeEditor` | `packages/ui-react/src/code-editor.tsx` | 主题直连 | `codeEditor` | 使用登记的 codeEditor 部件；宿主确认数据，专项入口按需导入。 |
| `EmojiPicker` | `packages/ui-react/src/emoji-picker.tsx` | 主题直连 | `emojiPicker` | 使用登记的 emojiPicker 部件；宿主确认数据，专项入口按需导入。 |
| `CommentComposer` | `packages/ui-react/src/comments.tsx` | 主题直连 | `comments` | 使用登记的 comments 部件；宿主确认数据，专项入口按需导入。 |
| `CommentThread` | `packages/ui-react/src/comments.tsx` | 主题直连 | `comments` | 使用登记的 comments 部件；宿主确认数据，专项入口按需导入。 |
| `Comments` | `packages/ui-react/src/comments.tsx` | 主题直连 | `comments` | 使用登记的 comments 部件；宿主确认数据，专项入口按需导入。 |
| `Schedule` | `packages/ui-react/src/schedule.tsx` | 主题直连 | `schedule` | 使用登记的 schedule 部件；宿主确认数据，专项入口按需导入。 |
| `LogStream` | `packages/ui-react/src/log-stream.tsx` | 主题直连 | `logStream` | 使用登记的 logStream 部件；宿主确认数据，专项入口按需导入。 |
| `Accordion` | `packages/ui-react/src/accordion.tsx` | 主题直连 | `accordion` | 公开根节点或部件直接使用 `accordion` 主题 family。 |
| `AdminSetupForm` | `packages/ui-react/src/admin-setup.tsx` | 组合覆盖 | `field`、`input`、`inputGroup`、`tooltip`、`button`、`alert` | 自有用户名、提交和错误节点分别实例化 Field/Input、Button、Alert；NewPasswordFields 继续实例化密码字段、输入组及 Tooltip。 |
| `AdminSetupPage` | `packages/ui-react/src/admin-setup.tsx` | 组合覆盖 | `field`、`input`、`inputGroup`、`tooltip`、`button`、`alert` | 只将 AdminSetupForm 放入 AuthPage 的原生页面结构；没有 Surface family 部件。 |
| `Affix` | `packages/ui-react/src/collection-tools.tsx` | 主题直连 | `affix` | 公开根节点或部件直接使用 `affix` 主题 family。 |
| `Alert` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `alert` | 公开根节点或部件直接使用 `alert` 主题 family。 |
| `AlertDialog` | `packages/ui-react/src/alert-dialog.tsx` | 主题直连 | `dialog` | Content 的 popup/backdrop 与 Title、Description、Body、Footer 使用 dialog 部件；Root 状态仍由 Base UI owner 管理。 |
| `ApiKeyManager` | `packages/ui-react/src/api-key.tsx` | 组合覆盖 | `dataTable`、`dataRegion`、`table`、`tableActions`、`field`、`input`、`textarea`、`select`、`checkbox`、`metadataList`、`alert`、`emptyState`、`errorState`、`badge`、`button`、`dialog`、`popover`、`toast`、`spinner` | 实际列表、筛选表单、状态反馈、时间预览和行操作分别实例化这些部件；凭据与业务状态仍由 manager owner 管理。 |
| `AppHeader` | `packages/ui-react/src/layout.tsx` | 组合覆盖 | `button`、`select` | AppHeaderFrame 是 native div 与 ReactNode slots，只实际渲染 ThemeModeButton 和 HeaderLocaleSelect；navigation 是宿主插槽，没有实例化 Nav 或 Toolbar。 |
| `AppShell` | `packages/ui-react/src/layout.tsx` | 组合覆盖 | `dialog`、`button`、`icon`、`select` | shell 使用原生 header/main/sidebar 几何与公开 slots，内部实例化 Dialog、Button、Icon、HeaderLocaleSelect；没有 ContentWorkspace、Nav 或 Toolbar 实例。 |
| `AspectRatio` | `packages/ui-react/src/media-viewer.tsx` | 主题直连 | `aspectRatio` | 公开根节点或部件直接使用 `aspectRatio` 主题 family。 |
| `AudioPlayer` | `packages/ui-react/src/creative-media.tsx` | 主题直连 | `audioPlayer` | 公开根节点或部件直接使用 `audioPlayer` 主题 family。 |
| `AuthPage` | `packages/ui-react/src/login.tsx` | 结构/实用 | — | 只创建 native main/header/section/form 语义结构并呈现宿主 slots；`.xui-surface` 是默认 CSS class，没有 Surface family 标记。 |
| `Avatar` | `packages/ui-react/src/avatar.tsx` | 主题直连 | `avatar` | 公开根节点或部件直接使用 `avatar` 主题 family。 |
| `AvatarGroup` | `packages/ui-react/src/avatar.tsx` | 主题直连 | `avatarGroup` | 公开根节点或部件直接使用 `avatarGroup` 主题 family。 |
| `BackToTop` | `packages/ui-react/src/collection-tools.tsx` | 主题直连 | `backToTop` | 公开根节点或部件直接使用 `backToTop` 主题 family。 |
| `Badge` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `badge` | 公开根节点或部件直接使用 `badge` 主题 family。 |
| `BarChart` | `packages/ui-react/src/chart.tsx` | 主题直连 | `chart` | 图表骨架、路径、检查及数据开关使用 chart family；D3 只负责计算。 |
| `Barcode` | `packages/ui-react/src/barcode.tsx` | 主题直连 | `barcode` | 公开根节点或部件直接使用 `barcode` 主题 family。 |
| `Blockquote` | `packages/ui-react/src/reading.tsx` | 主题直连 | `blockquote` | 公开根节点或部件直接使用 `blockquote` 主题 family。 |
| `BottomSheet` | `packages/ui-react/src/bottom-sheet.tsx` | 主题直连 | `bottomSheet` | 公开根节点或部件直接使用 `bottomSheet` 主题 family。 |
| `Breadcrumbs` | `packages/ui-react/src/breadcrumbs.tsx` | 主题直连 | `breadcrumbs` | 公开根节点或部件直接使用 `breadcrumbs` 主题 family。 |
| `BusinessLogExplorer` | `packages/ui-react/src/business-log.tsx` | 组合覆盖 | `button`、`field`、`input`、`select`、`toolbar`、`searchToolbar`、`dataTable`、`dataRegion`、`table`、`overflowText`、`loadingState`、`errorState`、`emptyState`、`alert`、`dialog`、`metadataList`、`codeBlock` | 查询区实例化 QueryForm/QueryField，列表实例化 DataTable，详情实例化 Dialog/MetadataList/CodeBlock；过滤值和日志状态由 explorer owner 管理，没有 FilterBuilder 或 Menu 实例。 |
| `Button` | `packages/ui-react/src/button.tsx` | 主题直连 | `button` | 公开根节点或部件直接使用 `button` 主题 family。 |
| `ButtonGroup` | `packages/ui-react/src/action-group.tsx` | 主题直连 | `buttonGroup` | 公开根节点或部件直接使用 `buttonGroup` 主题 family。 |
| `Calendar` | `packages/ui-react/src/calendar.tsx` | 主题直连 | `calendar` | 公开根节点或部件直接使用 `calendar` 主题 family。 |
| `Card` | `packages/ui-react/src/display.tsx` | 主题直连 | `card` | 公开根节点或部件直接使用 `card` 主题 family。 |
| `CardGroup` | `packages/ui-react/src/card-group.tsx` | 主题直连 | `cardGroup` | 公开根节点或部件直接使用 `cardGroup` 主题 family。 |
| `Carousel` | `packages/ui-react/src/carousel.tsx` | 主题直连 | `carousel` | 公开根节点或部件直接使用 `carousel` 主题 family。 |
| `Cascader` | `packages/ui-react/src/advanced-fields.tsx` | 主题直连 | `cascader` | 公开根节点或部件直接使用 `cascader` 主题 family。 |
| `ChatComposer` | `packages/ui-react/src/chat.tsx` | 主题直连 | `chatComposer` | 公开根节点或部件直接使用 `chatComposer` 主题 family。 |
| `ChatMessage` | `packages/ui-react/src/chat.tsx` | 主题直连 | `chatMessage` | 公开根节点或部件直接使用 `chatMessage` 主题 family。 |
| `ChatToolCalls` | `packages/ui-react/src/chat.tsx` | 主题直连 | `chatToolCalls` | 公开根节点或部件直接使用 `chatToolCalls` 主题 family。 |
| `Checkbox` | `packages/ui-react/src/forms.tsx` | 主题直连 | `checkbox` | 公开根节点或部件直接使用 `checkbox` 主题 family。 |
| `CheckboxGroup` | `packages/ui-react/src/choice-group.tsx` | 主题直连 | `checkboxGroup` | 公开根节点或部件直接使用 `checkboxGroup` 主题 family。 |
| `Citation` | `packages/ui-react/src/reading.tsx` | 主题直连 | `citation` | 公开根节点或部件直接使用 `citation` 主题 family。 |
| `ClickableCard` | `packages/ui-react/src/action-group.tsx` | 主题直连 | `clickableCard` | 公开根节点或部件直接使用 `clickableCard` 主题 family。 |
| `CodeBlock` | `packages/ui-react/src/code-block.tsx` | 主题直连 | `codeBlock` | 公开根节点或部件直接使用 `codeBlock` 主题 family。 |
| `ColorPicker` | `packages/ui-react/src/advanced-fields.tsx` | 主题直连 | `colorPicker` | 公开根节点或部件直接使用 `colorPicker` 主题 family。 |
| `Combobox` | `packages/ui-react/src/combobox.tsx` | 主题直连 | `combobox` | 公开根节点或部件直接使用 `combobox` 主题 family。 |
| `CommandPicker` | `packages/ui-react/src/command.tsx` | 主题直连 | `commandPicker` | 公开根节点或部件直接使用 `commandPicker` 主题 family。 |
| `Comment` | `packages/ui-react/src/content-display.tsx` | 主题直连 | `comment` | 公开根节点或部件直接使用 `comment` 主题 family。 |
| `ComplexSelector` | `packages/ui-react/src/selector.tsx` | 主题直连 | `complexSelector` | 公开根节点或部件直接使用 `complexSelector` 主题 family。 |
| `ConfigurableLoginPage` | `packages/ui-react/src/login.tsx` | 组合覆盖 | `field`、`input`、`inputGroup`、`button`、`alert`、`select` | 登录页实际实例化 Field、Input、PasswordInput、Button、Alert 和可选 LanguageSelect；AuthPage 外壳本身没有 Surface family 标记。 |
| `Container` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 提供原生布局、语义或内容插槽，尺寸由公开 style 与布局参数控制，不设独立 theme family。 |
| `ContentWorkspace` | `packages/ui-react/src/content-workspace.tsx` | 主题直连 | `contentWorkspace` | 公开根节点或部件直接使用 `contentWorkspace` 主题 family。 |
| `ContextMenu` | `packages/ui-react/src/context-menu.tsx` | 主题直连 | `menu` | Trigger 与 Popup/Item 等公开菜单部件投影 menu family；peer 保留 contextmenu 锚点和状态 owner。 |
| `ControlSizeProvider` | `packages/ui-react/src/foundation.tsx` | 服务/上下文 | — | 提供尺寸、主题、业务服务或路由上下文，不是独立视觉控件。 |
| `Copyable` | `packages/ui-react/src/copy-control.tsx` | 主题直连 | `copyable` | 公开根节点或部件直接使用 `copyable` 主题 family。 |
| `Countdown` | `packages/ui-react/src/time-display.tsx` | 主题直连 | `countdown` | 公开根节点或部件直接使用 `countdown` 主题 family。 |
| `DataRegion` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `dataRegion` | 公开根节点或部件直接使用 `dataRegion` 主题 family。 |
| `DataTable` | `packages/ui-react/src/data-table.tsx` | 主题直连 | `dataTable` | 公开根节点或部件直接使用 `dataTable` 主题 family。 |
| `DataTableFilter` | `packages/ui-react/src/data-table.tsx` | 组合覆盖 | `field` | 组件只把 props 交给 Field 并加查询宽度 class；没有 dataTable family part。 |
| `DataTableToolbar` | `packages/ui-react/src/data-table.tsx` | 组合覆盖 | `toolbar` | 组件只转发到 Toolbar；数据表 family 不作用于这个 wrapper。 |
| `DateInput` | `packages/ui-react/src/date-fields.tsx` | 组合覆盖 | `field`、`input` | 外层字段标签与帮助信息用 field；输入控件用 input。 |
| `DateRangeInput` | `packages/ui-react/src/date-fields.tsx` | 主题直连 | `dateRange` | 自有 Fieldset root、fields、error 与 actions 节点写入 dateRange parts；内部日期字段另实例化 Field/Input。 |
| `DateTimePicker` | `packages/ui-react/src/date-time.tsx` | 主题直连 | `dateTimePicker` | 公开根节点或部件直接使用 `dateTimePicker` 主题 family。 |
| `Dialog` | `packages/ui-react/src/dialog.tsx` | 主题直连 | `dialog` | 公开根节点或部件直接使用 `dialog` 主题 family。 |
| `DiffViewer` | `packages/ui-react/src/diff-viewer.tsx` | 主题直连 | `diffViewer` | 公开根节点或部件直接使用 `diffViewer` 主题 family。 |
| `Disclosure` | `packages/ui-react/src/navigation.tsx` | 主题直连 | `disclosure` | 公开根节点或部件直接使用 `disclosure` 主题 family。 |
| `DisclosureIndicator` | `packages/ui-react/src/navigation.tsx` | 主题直连 | `disclosure` | SVG 节点直接写入 disclosure/indicator part；自身是装饰性图形。 |
| `Divider` | `packages/ui-react/src/content-display.tsx` | 主题直连 | `divider` | 公开根节点或部件直接使用 `divider` 主题 family。 |
| `DurationInput` | `packages/ui-react/src/creation-fields.tsx` | 主题直连 | `durationInput` | 公开根节点或部件直接使用 `durationInput` 主题 family。 |
| `EditableText` | `packages/ui-react/src/advanced-fields.tsx` | 主题直连 | `editableText` | 公开根节点或部件直接使用 `editableText` 主题 family。 |
| `EmptyState` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `emptyState` | 公开根节点或部件直接使用 `emptyState` 主题 family。 |
| `ErrorState` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `errorState` | 公开根节点或部件直接使用 `errorState` 主题 family。 |
| `ExpandableText` | `packages/ui-react/src/content-display.tsx` | 主题直连 | `expandableText` | 公开根节点或部件直接使用 `expandableText` 主题 family。 |
| `Field` | `packages/ui-react/src/forms.tsx` | 主题直连 | `field` | 公开根节点或部件直接使用 `field` 主题 family。 |
| `Fieldset` | `packages/ui-react/src/forms.tsx` | 结构/实用 | — | 原生 fieldset/legend/help/error 结构保留浏览器语义；当前没有 field family 标记。 |
| `FileCard` | `packages/ui-react/src/content-display.tsx` | 主题直连 | `fileCard` | 公开根节点或部件直接使用 `fileCard` 主题 family。 |
| `FilterBuilder` | `packages/ui-react/src/filter-builder.tsx` | 主题直连 | `filterBuilder` | 公开根节点或部件直接使用 `filterBuilder` 主题 family。 |
| `FormActions` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 用 native div 分隔 secondary 与 children 两个公开槽，没有实例化 Toolbar 或 Button。 |
| `FormGrid` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 提供原生布局、语义或内容插槽，尺寸由公开 style 与布局参数控制，不设独立 theme family。 |
| `FormLayout` | `packages/ui-react/src/forms.tsx` | 服务/上下文 | — | 向后代 Field 提供布局上下文，不独立渲染主题根部件。 |
| `FormRepeater` | `packages/ui-react/src/form-repeater.tsx` | 主题直连 | `formRepeater` | 公开根节点或部件直接使用 `formRepeater` 主题 family。 |
| `Grid` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 提供原生布局、语义或内容插槽，尺寸由公开 style 与布局参数控制，不设独立 theme family。 |
| `GridItem` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 提供原生布局、语义或内容插槽，尺寸由公开 style 与布局参数控制，不设独立 theme family。 |
| `GroupedCombobox` | `packages/ui-react/src/grouped-combobox.tsx` | 主题直连 | `groupedCombobox` | 公开根节点或部件直接使用 `groupedCombobox` 主题 family。 |
| `HeaderBrand` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 提供原生布局、语义或内容插槽，尺寸由公开 style 与布局参数控制，不设独立 theme family。 |
| `Highlight` | `packages/ui-react/src/content-display.tsx` | 主题直连 | `highlight` | 公开根节点或部件直接使用 `highlight` 主题 family。 |
| `HoverCard` | `packages/ui-react/src/preview.tsx` | 主题直连 | `hoverCard` | 公开根节点或部件直接使用 `hoverCard` 主题 family。 |
| `Icon` | `packages/ui-react/src/display.tsx` | 主题直连 | `icon` | 公开根节点或部件直接使用 `icon` 主题 family。 |
| `IconButton` | `packages/ui-react/src/button.tsx` | 组合覆盖 | `button` | 直接返回 Button 并追加 data-icon；主题标记由被调用的 Button 写入。 |
| `Image` | `packages/ui-react/src/display.tsx` | 主题直连 | `image` | 公开根节点或部件直接使用 `image` 主题 family。 |
| `ImageCompare` | `packages/ui-react/src/creative-media.tsx` | 主题直连 | `imageCompare` | 公开根节点或部件直接使用 `imageCompare` 主题 family。 |
| `ImageCropper` | `packages/ui-react/src/creative-media.tsx` | 主题直连 | `imageCropper` | 公开根节点或部件直接使用 `imageCropper` 主题 family。 |
| `Indicator` | `packages/ui-react/src/reading.tsx` | 主题直连 | `indicator` | 公开根节点或部件直接使用 `indicator` 主题 family。 |
| `InfiniteScroll` | `packages/ui-react/src/collection-tools.tsx` | 主题直连 | `infiniteScroll` | 公开根节点或部件直接使用 `infiniteScroll` 主题 family。 |
| `InfoTip` | `packages/ui-react/src/preview.tsx` | 主题直连 | `infoTip` | 公开根节点或部件直接使用 `infoTip` 主题 family。 |
| `Input` | `packages/ui-react/src/forms.tsx` | 主题直连 | `input` | 公开根节点或部件直接使用 `input` 主题 family。 |
| `InputGroup` | `packages/ui-react/src/forms.tsx` | 主题直连 | `inputGroup` | 公开根节点或部件直接使用 `inputGroup` 主题 family。 |
| `Item` | `packages/ui-react/src/record-display.tsx` | 主题直连 | `item` | 公开根节点或部件直接使用 `item` 主题 family。 |
| `JsonEditor` | `packages/ui-react/src/json-editor.tsx` | 主题直连 | `jsonEditor` | 公开根节点或部件直接使用 `jsonEditor` 主题 family。 |
| `Kanban` | `packages/ui-react/src/kanban.tsx` | 主题直连 | `kanban` | 公开根节点或部件直接使用 `kanban` 主题 family。 |
| `Kbd` | `packages/ui-react/src/reading-aids.tsx` | 主题直连 | `kbd` | 公开根节点或部件直接使用 `kbd` 主题 family。 |
| `KeyValueEditor` | `packages/ui-react/src/key-value-editor.tsx` | 主题直连 | `keyValueEditor` | 公开根节点或部件直接使用 `keyValueEditor` 主题 family。 |
| `LanguageSelect` | `packages/ui-react/src/language.tsx` | 组合覆盖 | `select` | LanguageSelectView 只包装 SimpleSelect；select/control 等主题部件由 SimpleSelect 提供。 |
| `Lightbox` | `packages/ui-react/src/media-viewer.tsx` | 主题直连 | `lightbox` | 公开根节点或部件直接使用 `lightbox` 主题 family。 |
| `LineChart` | `packages/ui-react/src/chart.tsx` | 主题直连 | `chart` | 图表骨架、路径、检查及数据开关使用 chart family；D3 只负责计算。 |
| `LinkedText` | `packages/ui-react/src/display.tsx` | 主题直连 | `linkedText` | 公开根节点或部件直接使用 `linkedText` 主题 family。 |
| `List` | `packages/ui-react/src/lists.tsx` | 主题直连 | `list` | 公开根节点或部件直接使用 `list` 主题 family。 |
| `LoadingState` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `loadingState` | 公开根节点或部件直接使用 `loadingState` 主题 family。 |
| `Markdown` | `packages/ui-react/src/markdown.tsx` | 主题直连 | `markdown` | 公开根节点或部件直接使用 `markdown` 主题 family。 |
| `Masonry` | `packages/ui-react/src/arrange.tsx` | 主题直连 | `masonry` | 公开根节点或部件直接使用 `masonry` 主题 family。 |
| `MentionsInput` | `packages/ui-react/src/advanced-fields.tsx` | 主题直连 | `mentionsInput` | 公开根节点或部件直接使用 `mentionsInput` 主题 family。 |
| `Menu` | `packages/ui-react/src/menu.tsx` | 主题直连 | `menu` | 公开根节点或部件直接使用 `menu` 主题 family。 |
| `MenuLayout` | `packages/ui-react/src/menu-layout.tsx` | 组合覆盖 | `dialog`、`button`、`icon`、`select`、`nav`、`disclosure` | MenuLayout 实例化 AppShell 与 NavigationMenu；导航树内部使用 NavItem、DisclosureIndicator、Button，shell 内部使用 Dialog、Icon 和语言 Select，没有 Menu、TopNav、ContentWorkspace 或 Toolbar 实例。 |
| `MetadataList` | `packages/ui-react/src/record-display.tsx` | 主题直连 | `metadataList` | 公开根节点或部件直接使用 `metadataList` 主题 family。 |
| `MetricCard` | `packages/ui-react/src/metric-card.tsx` | 主题直连 | `metricCard` | 公开根节点或部件直接使用 `metricCard` 主题 family。 |
| `MobileNav` | `packages/ui-react/src/mobile-navigation.tsx` | 主题直连 | `mobileNav` | 公开根节点或部件直接使用 `mobileNav` 主题 family。 |
| `ModelProfileEditor` | `packages/ui-react/src/model-profile.tsx` | 组合覆盖 | `button`、`field`、`input`、`inputGroup`、`textarea`、`select`、`checkbox`、`combobox`、`disclosure`、`alert`、`loadingState`、`spinner`、`metadataList`、`toast`、`sheet`、`dialog` | Editor 在 Sheet 中打开 ModelProfileForm；表单实例化字段、密码输入组、选项、反馈、Toast 和元数据，确认弹层复用 dialog 部件。 |
| `ModelProfileForm` | `packages/ui-react/src/model-profile.tsx` | 组合覆盖 | `button`、`field`、`input`、`inputGroup`、`textarea`、`select`、`checkbox`、`combobox`、`disclosure`、`alert`、`loadingState`、`spinner`、`metadataList`、`toast` | 表单实际实例化以上部件；FormGrid/Stack 与操作分组是原生布局，不新增 theme family。 |
| `NativeSelect` | `packages/ui-react/src/forms.tsx` | 主题直连 | `select` | 原生 select 控件直接设置 select/control 与 controlSize 标记。 |
| `Nav` | `packages/ui-react/src/navigation.tsx` | 主题直连 | `nav` | 公开根节点或部件直接使用 `nav` 主题 family。 |
| `NavigationMenu` | `packages/ui-react/src/menu-layout.tsx` | 组合覆盖 | `nav`、`disclosure`、`button` | 导航树用 NavItem 与 DisclosureIndicator；折叠、行操作和分支动作使用 Button，没有 Menu 或 TopNav 实例。 |
| `NavItem` | `packages/ui-react/src/navigation.tsx` | 主题直连 | `nav` | useRender 合并后的链接节点直接设置 nav/item 与 current/selected 状态。 |
| `NewPasswordFields` | `packages/ui-react/src/password.tsx` | 组合覆盖 | `field`、`input`、`inputGroup`、`tooltip` | 两个 Field 包含 PasswordInput/InputGroup；校验说明由 Tooltip 定位，错误仍关联 Field。 |
| `NotificationCenter` | `packages/ui-react/src/notification-center.tsx` | 主题直连 | `notificationCenter` | 公开根节点或部件直接使用 `notificationCenter` 主题 family。 |
| `NumberInput` | `packages/ui-react/src/text-inputs.tsx` | 主题直连 | `numberInput` | 公开根节点或部件直接使用 `numberInput` 主题 family。 |
| `OTPInput` | `packages/ui-react/src/advanced-fields.tsx` | 主题直连 | `otpInput` | 验证码输入槽直接使用 otpInput 部件。 |
| `Outline` | `packages/ui-react/src/document-nav.tsx` | 主题直连 | `outline` | 公开根节点或部件直接使用 `outline` 主题 family。 |
| `OverflowList` | `packages/ui-react/src/lists.tsx` | 主题直连 | `overflowList` | 公开根节点或部件直接使用 `overflowList` 主题 family。 |
| `OverflowText` | `packages/ui-react/src/display.tsx` | 主题直连 | `overflowText` | 公开根节点或部件直接使用 `overflowText` 主题 family。 |
| `Overlay` | `packages/ui-react/src/media-viewer.tsx` | 主题直连 | `overlay` | 公开根节点或部件直接使用 `overlay` 主题 family。 |
| `PageHeader` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 提供原生布局、语义或内容插槽，尺寸由公开 style 与布局参数控制，不设独立 theme family。 |
| `Pagination` | `packages/ui-react/src/pagination.tsx` | 主题直连 | `pagination` | 公开根节点或部件直接使用 `pagination` 主题 family。 |
| `PasswordChangeForm` | `packages/ui-react/src/password-change.tsx` | 组合覆盖 | `field`、`input`、`inputGroup`、`button`、`alert`、`tooltip` | 当前密码和 NewPasswordFields 实例化字段、输入组、按钮与 Tooltip；结果使用 Alert，不渲染 Result。 |
| `PasswordInput` | `packages/ui-react/src/text-inputs.tsx` | 组合覆盖 | `input`、`inputGroup` | PasswordInput 用 InputGroup.Root/Addon/Button 包住公开 Input；主题标记来自这两个子部件。 |
| `PasswordStrengthInput` | `packages/ui-react/src/password.tsx` | 组合覆盖 | `input`、`inputGroup` | 内部复用 PasswordInput；强度计量器是原生 meter，没有 progress family。 |
| `PieChart` | `packages/ui-react/src/chart.tsx` | 主题直连 | `chart` | 图表骨架、路径、检查及数据开关使用 chart family；D3 只负责计算。 |
| `Popover` | `packages/ui-react/src/popover.tsx` | 主题直连 | `popover` | 公开根节点或部件直接使用 `popover` 主题 family。 |
| `Progress` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `progress` | 公开根节点或部件直接使用 `progress` 主题 family。 |
| `QRCode` | `packages/ui-react/src/qr-code.tsx` | 主题直连 | `qrCode` | 编码图直接使用 qrCode 部件。 |
| `QueryField` | `packages/ui-react/src/search-toolbar.tsx` | 组合覆盖 | `field` | 只把 props 转发给 Field 并附加 query width；字段标记由 Field 写入。 |
| `QueryForm` | `packages/ui-react/src/search-toolbar.tsx` | 组合覆盖 | `searchToolbar`、`toolbar`、`button`、`disclosure` | 实际渲染 SearchToolbarFrame、Toolbar、可选 Button 与 DisclosureIndicator；fields/actions 是宿主 slots，不会自动实例化 Field。 |
| `Radio` | `packages/ui-react/src/forms.tsx` | 主题直连 | `radio` | 公开根节点或部件直接使用 `radio` 主题 family。 |
| `RadioGroup` | `packages/ui-react/src/choice-group.tsx` | 主题直连 | `radioGroup` | 公开根节点或部件直接使用 `radioGroup` 主题 family。 |
| `Rating` | `packages/ui-react/src/advanced-fields.tsx` | 主题直连 | `rating` | 公开根节点或部件直接使用 `rating` 主题 family。 |
| `RenderBoundary` | `packages/ui-react/src/feedback.tsx` | 服务/上下文 | — | 承载 React 子树错误恢复边界，回退内容由宿主提供。 |
| `Resizable` | `packages/ui-react/src/panels.tsx` | 主题直连 | `resizable` | 公开根节点或部件直接使用 `resizable` 主题 family。 |
| `Result` | `packages/ui-react/src/content-display.tsx` | 主题直连 | `result` | 公开根节点或部件直接使用 `result` 主题 family。 |
| `RouteLink` | `packages/ui-react/src/route.tsx` | 组合覆盖 | `nav` | RouteLink 把导航请求交给服务并渲染 NavItem；nav/item 标记来自 NavItem。 |
| `RouteProvider` | `packages/ui-react/src/route.tsx` | 服务/上下文 | — | 提供尺寸、主题、业务服务或路由上下文，不是独立视觉控件。 |
| `ScrollArea` | `packages/ui-react/src/scroll-area.tsx` | 主题直连 | `scrollArea` | 公开根节点或部件直接使用 `scrollArea` 主题 family。 |
| `SearchInput` | `packages/ui-react/src/text-inputs.tsx` | 组合覆盖 | `input`、`inputGroup` | 搜索输入由 InputGroup.Root、Input 和 InputGroup.Button 组成，主题标记在这些子节点。 |
| `SearchToolbar` | `packages/ui-react/src/search-toolbar.tsx` | 主题直连 | `searchToolbar` | 公开根节点或部件直接使用 `searchToolbar` 主题 family。 |
| `Section` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 提供原生布局、语义或内容插槽，尺寸由公开 style 与布局参数控制，不设独立 theme family。 |
| `Select` | `packages/ui-react/src/select.tsx` | 主题直连 | `select` | 公开根节点或部件直接使用 `select` 主题 family。 |
| `SelectableCard` | `packages/ui-react/src/forms.tsx` | 主题直连 | `selectableCard` | 公开根节点或部件直接使用 `selectableCard` 主题 family。 |
| `Separator` | `packages/ui-react/src/display.tsx` | 主题直连 | `separator` | 公开根节点或部件直接使用 `separator` 主题 family。 |
| `ServicesProvider` | `packages/ui-react/src/services.tsx` | 服务/上下文 | — | 提供尺寸、主题、业务服务或路由上下文，不是独立视觉控件。 |
| `Sheet` | `packages/ui-react/src/sheet.tsx` | 主题直连 | `sheet` | 公开根节点或部件直接使用 `sheet` 主题 family。 |
| `SidebarFooterContent` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 提供原生布局、语义或内容插槽，尺寸由公开 style 与布局参数控制，不设独立 theme family。 |
| `SidebarFooterRow` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 提供原生布局、语义或内容插槽，尺寸由公开 style 与布局参数控制，不设独立 theme family。 |
| `SignaturePad` | `packages/ui-react/src/creative-media.tsx` | 主题直连 | `signaturePad` | 公开根节点或部件直接使用 `signaturePad` 主题 family。 |
| `SimpleSelect` | `packages/ui-react/src/forms.tsx` | 组合覆盖 | `select` | SimpleSelect 转发到 SimpleSelectControl，由 SelectTrigger/Popup 等子部件写入 select parts。 |
| `Skeleton` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `skeleton` | 公开根节点或部件直接使用 `skeleton` 主题 family。 |
| `Slider` | `packages/ui-react/src/slider.tsx` | 主题直连 | `slider` | 公开根节点或部件直接使用 `slider` 主题 family。 |
| `SnapPaging` | `packages/ui-react/src/mobile-navigation.tsx` | 主题直连 | `snapPaging` | 公开根节点或部件直接使用 `snapPaging` 主题 family。 |
| `SortableList` | `packages/ui-react/src/arrange.tsx` | 主题直连 | `sortableList` | 公开根节点或部件直接使用 `sortableList` 主题 family。 |
| `SortButton` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 按钮节点直接设置 table/sortButton part。 |
| `Spinner` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `spinner` | 公开根节点或部件直接使用 `spinner` 主题 family。 |
| `Stack` | `packages/ui-react/src/layout.tsx` | 结构/实用 | — | 提供原生布局、语义或内容插槽，尺寸由公开 style 与布局参数控制，不设独立 theme family。 |
| `StatusDot` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `statusDot` | 公开根节点或部件直接使用 `statusDot` 主题 family。 |
| `Stepper` | `packages/ui-react/src/stepper.tsx` | 主题直连 | `stepper` | 公开根节点或部件直接使用 `stepper` 主题 family。 |
| `StructuredLogExplorer` | `packages/ui-react/src/structured-log.tsx` | 组合覆盖 | `button`、`field`、`input`、`select`、`tokenizer`、`toolbar`、`searchToolbar`、`dataTable`、`dataRegion`、`table`、`loadingState`、`errorState`、`emptyState`、`alert`、`dialog`、`metadataList`、`codeBlock`、`contentWorkspace`、`tabs`、`toast` | 查询/Token 条件、DataTable、详情 Dialog 与可选 ContentWorkspace/Tabs 实际由这些部件组成；过滤和日志状态归 explorer owner，没有 FilterBuilder 或 Menu 实例。 |
| `Surface` | `packages/ui-react/src/feedback.tsx` | 主题直连 | `surface` | 公开根节点或部件直接使用 `surface` 主题 family。 |
| `SwipeActions` | `packages/ui-react/src/mobile-navigation.tsx` | 主题直连 | `swipeActions` | 公开根节点或部件直接使用 `swipeActions` 主题 family。 |
| `Switch` | `packages/ui-react/src/forms.tsx` | 主题直连 | `switch` | 公开根节点或部件直接使用 `switch` 主题 family。 |
| `Table` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 公开根节点或部件直接使用 `table` 主题 family。 |
| `TableActions` | `packages/ui-react/src/table-actions.tsx` | 主题直连 | `tableActions` | 公开根节点或部件直接使用 `tableActions` 主题 family。 |
| `TableBody` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 原生 tbody 节点直接设置 table/body part。 |
| `TableCaption` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 原生 caption 节点直接设置 table/caption part。 |
| `TableCell` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 原生 td 节点直接设置 table/cell part。 |
| `TableContainer` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 原生滚动 region 直接设置 table/container part。 |
| `TableExpandButton` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 原生 button 节点直接设置 table/expandButton part。 |
| `TableExpandedRow` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 原生 tr/td 节点直接设置 table/row、expandedRow 与 cell parts。 |
| `TableHead` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 原生 thead 节点直接设置 table/head part。 |
| `TableHeaderCell` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 原生 th 节点直接设置 table/headerCell part。 |
| `TableRow` | `packages/ui-react/src/table.tsx` | 主题直连 | `table` | 原生 tr 节点直接设置 table/row part。 |
| `TableSelectionToolbar` | `packages/ui-react/src/virtual-table.tsx` | 主题直连 | `tableSelection` | 批量选择工具条直接使用 tableSelection 部件。 |
| `Tabs` | `packages/ui-react/src/tabs.tsx` | 主题直连 | `tabs` | 公开根节点或部件直接使用 `tabs` 主题 family。 |
| `Tag` | `packages/ui-react/src/display.tsx` | 主题直连 | `tag` | 公开根节点或部件直接使用 `tag` 主题 family。 |
| `TagInput` | `packages/ui-react/src/creation-fields.tsx` | 主题直连 | `tagInput` | 公开根节点或部件直接使用 `tagInput` 主题 family。 |
| `Textarea` | `packages/ui-react/src/forms.tsx` | 主题直连 | `textarea` | 公开根节点或部件直接使用 `textarea` 主题 family。 |
| `ThemeModeButton` | `packages/ui-react/src/theme.tsx` | 组合覆盖 | `button` | 组件将主题控制接线后渲染 Button；button/root 标记由 Button 写入。 |
| `ThemeScope` | `packages/ui-react/src/foundation.tsx` | 服务/上下文 | — | 提供尺寸、主题、业务服务或路由上下文，不是独立视觉控件。 |
| `Thumbnail` | `packages/ui-react/src/media-viewer.tsx` | 主题直连 | `thumbnail` | 公开根节点或部件直接使用 `thumbnail` 主题 family。 |
| `TimeInput` | `packages/ui-react/src/date-fields.tsx` | 组合覆盖 | `field`、`input` | 外层字段标签与帮助信息用 field；输入控件用 input。 |
| `Timeline` | `packages/ui-react/src/content-display.tsx` | 主题直连 | `timeline` | 公开根节点或部件直接使用 `timeline` 主题 family。 |
| `Timer` | `packages/ui-react/src/time-display.tsx` | 主题直连 | `timer` | 公开根节点或部件直接使用 `timer` 主题 family。 |
| `Timestamp` | `packages/ui-react/src/time-display.tsx` | 主题直连 | `timestamp` | 公开根节点或部件直接使用 `timestamp` 主题 family。 |
| `Toast` | `packages/ui-react/src/toast.tsx` | 主题直连 | `toast` | 公开根节点或部件直接使用 `toast` 主题 family。 |
| `ToggleGroup` | `packages/ui-react/src/toggle-group.tsx` | 主题直连 | `toggleGroup` | 公开根节点或部件直接使用 `toggleGroup` 主题 family。 |
| `Tokenizer` | `packages/ui-react/src/tokenizer.tsx` | 主题直连 | `tokenizer` | 公开根节点或部件直接使用 `tokenizer` 主题 family。 |
| `Toolbar` | `packages/ui-react/src/layout.tsx` | 主题直连 | `toolbar` | 公开根节点或部件直接使用 `toolbar` 主题 family。 |
| `ToolbarGroup` | `packages/ui-react/src/layout.tsx` | 主题直连 | `toolbar` | 节点直接设置已注册的 toolbar/group part。 |
| `Tooltip` | `packages/ui-react/src/tooltip.tsx` | 主题直连 | `tooltip` | 公开根节点或部件直接使用 `tooltip` 主题 family。 |
| `TopNav` | `packages/ui-react/src/document-nav.tsx` | 主题直连 | `topNav` | 公开根节点或部件直接使用 `topNav` 主题 family。 |
| `Tour` | `packages/ui-react/src/arrange.tsx` | 主题直连 | `tour` | 公开根节点或部件直接使用 `tour` 主题 family。 |
| `Transfer` | `packages/ui-react/src/advanced-fields.tsx` | 主题直连 | `transfer` | 公开根节点或部件直接使用 `transfer` 主题 family。 |
| `TreeList` | `packages/ui-react/src/tree-list.tsx` | 主题直连 | `treeList` | 公开根节点或部件直接使用 `treeList` 主题 family。 |
| `TreeMultiSelect` | `packages/ui-react/src/creation-fields.tsx` | 主题直连 | `treeMultiSelect` | 公开根节点或部件直接使用 `treeMultiSelect` 主题 family。 |
| `Typography` | `packages/ui-react/src/display.tsx` | 主题直连 | `typography` | 公开根节点或部件直接使用 `typography` 主题 family。 |
| `Upload` | `packages/ui-react/src/upload.tsx` | 主题直连 | `upload` | 公开根节点或部件直接使用 `upload` 主题 family。 |
| `VideoPlayer` | `packages/ui-react/src/creative-media.tsx` | 主题直连 | `videoPlayer` | 公开根节点或部件直接使用 `videoPlayer` 主题 family。 |
| `VirtualList` | `packages/ui-react/src/collection-tools.tsx` | 主题直连 | `virtualList` | 公开根节点或部件直接使用 `virtualList` 主题 family。 |
| `VirtualTable` | `packages/ui-react/src/virtual-table.tsx` | 组合覆盖 | `dataTable`、`table` | 虚拟窗口复用 dataTable 行事实和原生 table 结构。 |
| `VisuallyHidden` | `packages/ui-react/src/reading-aids.tsx` | 结构/实用 | — | 提供辅助技术可见的语义内容，不属于视觉主题部件。 |
