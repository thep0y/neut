# @neut/ui Solid 2 原生适配审查报告

> 审查对象：`/home/thepoy/neut/ui`（@neut/ui，60 个组件 + 自研 positioner）  
> 分支 / 提交：`feat/solid-2-native` / `b47a441`  
> 日期：2026-11-30  
> 审查基准：SolidJS 2.0.4 官方文档与示例（`documentation/solid-2.0/`、`examples/`）、安装版 `solid-js@2.0.4` / `@solidjs/web@2.0.4` / `@solidjs/signals@2.0.4` 的类型与运行时实现、Base UI / shadcn/ui 的功能语义。  
> 关系：本报告聚焦 **Solid 2 原生化、性能与可维护性**；通用正确性缺陷、无障碍与交互 bug 的完整清单见仓库根目录既有 `AUDIT_REPORT.md`，两报告重叠处只补 Solid 2 角度，不重复描述。

> 2026-12-02 后续调整：SSR 产物结构尚未整理完成，`bun run build` 暂不生成 `dist/server`，
> `exports` 也不提供 `node` 条件；本报告中涉及的 SSR/hydration 修复记录是迁移期历史，恢复 SSR 时需要重新校验。

## 修复进度（2026-11-30 至 12-02，第一至一百五十八批）

| 条目 | 状态 | 说明 |
| :--- | :--- | :--- |
| P0 SSR：useFocusTrap / Drawer 组件体读 document | 已修复 | SSR 安全的惰性焦点保存；check-ssr 新增 Drawer/DatePicker/TimePicker/Dialog(open)/Popover(open) 共 12 用例全绿 |
| Switch 受控 hidden input 无 change 接线 / 无 aria-labelledby | 已修复 | label[for]、FormData、cancel 回写、自引用可访问名；+5 用例 |
| Combobox 受控 value 与 input 文本分叉 | 已修复 | inputValue 改为 value 派生 + 编辑快照覆盖；+2 用例 |
| Toast 滑动监听无 teardown / 单 paused 布尔 | 已修复 | onSettled 清理 + 暂停源集合；+5 用例 |
| data-table 页码 effect 回写导致空页中间态 | 已修复 | 读时钳制 pageIndex；回归用例断言无 0 行中间态 |
| DialogSurface children 首次缓存冻结 | 已修复 | 删除 cachedChildren，条件 children 跟随更新；+1 用例 |
| DatePicker showOutsideDays 被显式 undefined 击穿 | 已修复 | `?? true` 归一；+2 用例 |
| Tabs 高亮 effect 回写 + 全局 activeElement | 已修复 | 派生 highlight + 本地导航覆盖 + 本 tablist 焦点判定；+1 用例 |
| Resizable 每 pointermove 强制 layout | 已修复 | pointerdown 缓存 groupSize/RTL sign；既有 365 用例全绿 |
| 233 处 `createMemo(() => ({ ...omit(...) }))` | 已修复 | codemod 改为直接 spread `omit` 视图（229 文件 / 233 处），恢复 OmitView 快路径；全量测试/覆盖率通过 |
| Toast 同 id 退场中无法复活 | 已修复 | `createToast` 清 `delete`；lifecycle 仅在外部 dismiss 关闭时允许 revive，撤销 exitTimer；+2 用例 |
| Calendar 无网格键盘/roving（44 个 Tab 停靠点） | 已修复 | 新增 useCalendarFocus：role=grid/row/gridcell、单 tab stop、方向/Home/End/PageUp/PageDown、跨月焦点、完整 aria-label；+10 用例 |
| data-table 表头对象每次调用全新建 | 已修复 | Header 按 column 身份 WeakMap 缓存 + memo；列显隐不再重建表头；+1 身份用例 |
| PR CI paths 漏构建/dev/文档配置 | 已修复 | 补 vite.config.ssr/dev/shared、dev/**、docs/**、README/AGENTS/SOLID2 |
| Select 键盘缺 Home/End/Page/typeahead | 已修复 | SelectContent 增加 Home/End/PageUp/PageDown 与前缀 typeahead；typeahead 抽到内部 `~/utils/typeahead` 供菜单/Select 共用；+4 用例 |
| Toast 退场固定等 200ms | 已修复 | lifecycle 暴露 completeExit；Toast `animationend`（仅自身）立即移除，200ms 兜底保留且不会重复移除；+2 用例 |
| 20+ 个 context 包装器复制粘贴 | 已收敛 | 新增 `~/utils/context` 的 createRequiredContext（default-less context + 中文错误翻译）；14 个 context 文件、18 处包装器改用它；保留可选的 ContextMenuGroupContext 与泛型 ToggleGroup 特例 |
| 客户端构建不可 hydrate（lucide 预编译 DOM） | 已修复 | client/dev 构建启用 `solidPlugin({ ssr: true })` 的 hydratable DOM，并把 `@lucide/solid` 按 solid 源码条件内联；新增 `check:hydration`（SSR → jsdom hydrate 6 用例）并接入 `check:build` |
| hydration 覆盖不足 | 已扩展 | 用例 6 → 10，新增 Tabs/Table/Dialog(closed)/Popover(closed)；发现 Select(closed) 的 SSR/客户端 hydration id 偏移，暂不纳入并列为下一批修复项 |
| Select 高亮/选中 O(n) 扇出 | 已修复 | Select 根状态新增按 value 分片的 store projection（`itemFlags`），Item 只读自己的叶子；键盘高亮从“N 个选项全重跑”降为 2 个叶子；+1 扇出计数用例 |
| data-table 行选中 O(n) 扇出 | 已修复 | createTableState 新增按 row id 分片的 selectionFlags projection；Row.getIsSelected 只读自己的叶子，切换一行不再让整页行重跑；+1 扇出计数用例 |
| Combobox 高亮/选中 O(n) 扇出 | 已修复 | 新增 filtered index map + 按 index 分片的 active/selected projection；Item 只读自己的标记叶子；+1 扇出计数用例 |
| data-table Cell 每次调用全新建 | 已修复 | Row 内按 column.id 缓存 Cell；重复 getVisibleCells / 列显隐切换复用同一 Cell 对象，消费者 <For> 不整表重建；+2 身份用例 |
| HoverCard 第 4 份手写 Presence | 已修复 | useHoverCardContent 改用通用 `usePresence`（animationend + 300ms 兜底），删除本地 exitDone/动画监听状态机；行为与 Tooltip/Popover 对齐 |
| Sidebar 移动端判定 SSR/首帧分叉 | 已修复 | useIsMobile 首帧固定 false，onSettled 后再写 matchMedia 真值；hydration 新增 SidebarProvider 用例（11/11）；+1 首帧回归用例 |
| Popover onOpenChange 缺 ChangeEventDetails | 已修复 | 新增 PopoverChangeEventReason/Details；trigger-press/outside-press/escape-key 传 reason+event，callback 先于落状态并支持 cancel()；+4 语义用例 |
| Tooltip/HoverCard onOpenChange 缺 ChangeEventDetails | 已修复 | 新增 Tooltip/HoverCard 的 reason 联合与 Details；hover/focus/escape/mousedown/group-claim 传 reason+event，支持 cancel()；+2 语义用例 |
| ref shim 的 cleanup 无回归用例 | 已补 | 新增 `tests/utils/ref-effect.test.tsx`：验证 createRefEffect 的 setup 返回值在组件卸载时执行；确认现有 signal+effect shim 在 owner 释放时清理，无需两段式重写 |
| `allowPropagation()` 死 API | 已移除 | ChangeEventDetails 及 Drawer/ContextMenu/ToggleGroup/TimePicker/NumberInput 的重复类型删除 `allowPropagation`/`isPropagationAllowed`；测试、docs/architecture、docs/utils 同步；保留真实有行为的 cancel() |
| SelectTrigger 依赖 Lucide 动态图标 | 已修复 | 内联静态 chevron SVG，去掉 SelectTrigger 对 @lucide/solid/Dynamic 的运行时依赖；关闭态 Select hydration 仍有 id 偏移，继续作为已知项跟踪 |
| hydration 只验证静态首帧 | 已补 | Dialog/Popover 用例增加 hydrate 后点击交互断言：事件委托与 Portal 打开态仍可用；hydration 11/11 |
| hydration 交互覆盖不足 | 已扩展 + 误报纠正 | 新增 Drawer/Switch/Accordion hydrate 后交互断言；此前 Accordion 失败是 harness 缓存旧 DOM 引用，已改为重新查询 |
| ComboboxItem 用 any 兜泛型 | 已修复 | Combobox context 暴露泛型 `useComboboxContext<T>`；ComboboxItem 改泛型组件，value 用 T 而非 any，删掉 biome-ignore |
| Select(closed) hydration id 偏移 | 已澄清 | 移除 harness 的 per-case renderId 后 14/14 通过；confirmed 是测试隔离方式导致的 key 命名空间错位，不是 Select 组件缺陷 |
| hydration 交互覆盖 | 继续扩展 | 新增 Tabs 点击切换、Calendar 键盘 ArrowRight 的 post-hydrate 断言；hydration 15/15 |
| CarouselDots/FieldError 在 `.map` 里建 DOM | 已修复 | CarouselDots 改 `<For>` + memo 下标数组；FieldError 错误列表改 `<For>`/`<Show keyed>`，保留去重行为 |
| 文档仍在教 Solid 1 ref 写法 / 构建状态 | 已修复 | docs/architecture 事件绑定改 createRefEffect 两段式示例，构建章节补 hydratable client/dist/dev；SOLID2_MIGRATION 状态、计数、守卫名与 SSR/hydration 数字同步 |
| data-table 过滤/排序热路径重复查表 | 已优化 | createRowModel 先编译 filters（column/accessor/filterFn）与 sorting（comparator）再逐行执行，避免每行/每次比较重复查表与条件分支 |
| Drawer/TimePicker 事件详情包装器重复 | 已移除 | 两处仅做“固定 reason 类型”的 wrapper 删除，Drawer/TimePicker 直接调用 `createChangeEventDetails<R>`；同步删除对应测试与 DESIGN 引用 |
| Biome 路径与注释不一致 | 已修复 | check/check:ci 的 Biome 范围补 `.github/scripts`、vite/vitest 配置；格式化并清理 scripts 内的 optional-chain/格式问题 |
| SidebarMenuButton tooltip 分支复制整段按钮 JSX | 已修复 | 始终渲染一个 TooltipTrigger，Tooltip 用 `disabled={!tooltip}` 控制；TooltipContent 仅在有 tooltip 时挂载，删除重复的 fallback 按钮 |
| hydration 打开态浮层覆盖 | 已扩展 | 新增 Select(defaultOpen)、Combobox(defaultOpen) 用例；打开态浮层内容在 hydrate 后与 SSR 一致，hydration 17/17 |
| 打开态浮层交互未验证 | 已补 | Select/Combobox defaultOpen 均在 hydrate 后点击选项并断言选中结果；Combobox 之前失败是 harness 用不存在的 data-value 选择器，改按 role=option 文本定位后 17/17 |
| data-table 列状态读取 O(n) 扇出 | 已优化 | createTableColumns 为排序/可见/过滤值新增按 column.id 分片的 store projection；切换一列不再让所有 Column/表头重跑 |
| Checkbox 未传 name 仍提交 / onCheckedChange 混入 DOM | 已修复 | 删除 name 默认回退 id；`onCheckedChange` 加入 omit 列表，不再作为原生属性透传 |
| MessageScrollerButton 手写 bound-handler 分发 | 已修复 | 改用共享 `callEventHandler`，覆盖普通函数与 `[handler, data]` 两种形态，删除重复的分发分支 |
| RadioGroup item 各自 querySelectorAll 算 roving tabindex | 已修复 | 组级 `tabStop` memo 维护注册项/禁用状态，item 只读该 memo；选值/禁用变化不再 O(n²) DOM 查询 |
| ImagePreload SSR 直接 return null | 已修复 | 服务端分支改用 `useHead` 输出 link（含 srcset/href/crossorigin/referrerpolicy/fetchpriority），客户端仍按 data-img-key 认领 SSR link；check-ssr 增加 head 断言，13/13 |
| TimePicker 每次按键新建 Intl.DateTimeFormat | 已修复 | `getMeridiemLabels` 按 locale 缓存 `Intl.DateTimeFormat` 实例，避免每键 2 次构造；`formatToParts` 每次仍取最新结果 |
| AccordionContent 丢弃用户 style / onAnimationEnd 被覆盖 | 已修复 | 合并 `props.style` 与 `--accordion-panel-height`；`onAnimationEnd` 加入 omit 并用 `callEventHandler` 组合，用户 `preventDefault()` 可接管退场 |
| PopoverContent 原生属性面缺失 / onKeyDown 被 spread 覆盖 | 已修复 | Props 扩展 `HTMLAttributes<"div">`（aria-label/role 等可传）；`onKeyDown` 加入 omit，内部 `callEventHandler` + modal Tab 陷阱组合，用户 `preventDefault()` 可跳过内部处理 |
| DialogSurface 用户 onAnimationEnd 覆盖内部卸载 | 已修复 | `onAnimationEnd` 加入 omit；先 `callEventHandler` 再执行内部 target/open 判断，`preventDefault()` 可接管退场 |
| Combobox autoHighlight 用 effect 回写 active index | 已修复 | 改为 `active = override(token) ?? autoActiveIndex` 派生；auto 模式 token 含 open/filter/disabled 快照，非 auto 模式保留跨过滤的用户高亮，删除两个回写 effect |
| Combobox 禁用项用 Set signal，全表复制/广播 | 已修复 | 禁用状态改 `createStore` 按 optionId 存布尔叶子；每个 item 只读自己的 key，注册/注销不再复制整 Set |
| Select 外部 pointerdown 被捕获阶段 stopPropagation 吞掉 | 已修复 | 捕获监听只关闭 Select，不再阻断事件；测试改为同时断言 onOpenChange 与目标仍收到 pointerdown；DESIGN 同步 |
| MessageScrollerButton 用 effect 写 inert | 已修复 | 删除 effect 与元素 signal，直接 JSX `inert={!active()}`；测试改断言 inert 属性，避免 jsdom 属性反射差异 |
| 外部点击关闭 4 份独立实现 | 已统一 | 新增 `useOutsidePress`（enabled/isOutside/onOutside/eventName），Select、Combobox、DropdownMenu、ContextMenu 全部切到同一 hook；各组件只保留 `isOutside` 谓词差异 |
| QuestionnaireItem effect 与 JSX 双写 inert | 已修复 | 删除 inert effect 与只服务它的 element signal；保留 JSX `inert`，测试改断言属性 |
| ContextMenu/DropdownMenu 焦点归还逐字复制 | 已抽取 | 新增 `useMenuFocusReturn`（受控关闭兜底 + closedInternally 双通道 + restoreFocus），两个菜单共用 |
| Tooltip/HoverCard 延迟开关机约 55 行 ×2 | 已抽取 | 新增 `useHoverIntent`（open/close 定时器、立即开关、keepOpen、onBeforeOpen 抢占钩子、owner teardown）；TooltipGroup claim 通过 onBeforeOpen 注入 |
| data-table 热路径优化缺少回归约束 | 已补 | 新增“50 行过滤+排序只调用一次 getFilterFn/getComparator”的不变量测试，锁住编译一次列函数的优化 |
| Calendar 多月视图 canNext 只按首月算 | 已修复 | canNext 改为按 `currentMonth + numberOfMonths - 1` 与 max 比较，最后一个月到上限后 Next 正确禁用；新增多月 max 用例 |
| ComboboxList/Collection 强制 any，无法获得泛型类型 | 已改善 | 两个容器改为 `<T = any>` 的 opt-in 泛型并透传 `useComboboxContext<T>`；显式指定 T 或由 Collection items 推断时 render-prop 参数有类型，默认保留既有 DX |
| TimePicker 列用 scrollIntoView 可能连带滚页面 | 已修复 | 改为只调整列容器 scrollTop：按 option.offsetTop/offsetHeight 与容器 clientHeight 判断上下越界；测试改为 mock 布局并断言 scrollTop |
| Calendar disabled 只支持 boolean/function，缺 rdp Matcher | 已修复 | 新增 `CalendarDayMatcher`（Date/区间/before/after/dayOfWeek/函数/数组），统一在 isDayDisabled 归一；min/max 仍是硬边界 |
| ImagePreload effect 依赖每次新建的 imgAttributes 对象 | 已修复 | 用 src/srcSet/sizes/crossorigin/referrerpolicy/fetchpriority 组成稳定签名作为 effect 依赖，blur/alt 翻转不再拆建 preload link |
| Button/Skeleton/Textarea 无专属测试目录 | 已补 | 新增镜像路径测试：Button 多态/onClick/disabled/icon，Skeleton 属性与 class 合并，Textarea 输入与 disabled |
| DatePicker 用 defaultMonth={value()} 伪受控 | 已修复 | DatePicker 自维护 month 信号，受控 value 变化时同步月份，并接 Calendar month/onMonthChange；新增打开中切月用例 |
| ImageElement 无条件 `img.src = img.src` | 已修复 | 删除 React hydration 兼容残留；错误事件由原生 `onError` 处理，不再强制重设 src |
| Select 高亮项 scrollIntoView 可能连带滚页面 | 已修复 | 改为只调整 listbox 自身 scrollTop（offsetTop/offsetHeight + clientHeight），新增键盘高亮滚动用例 |
| Positioner autoUpdate 被配置依赖反复重挂 | 已修复 | 拆成两个 effect：配置变化只重算；订阅生命周期只依赖 reference/floating，middleware/placement 变化不再重建 scroll/RO/visualViewport 监听 |
| Positioner middlewareData 整对象扇出 | 已修复 | Positioner 新增 referenceHidden/escaped/matchWidth/itemAlignPanelHeight 细粒度访问器；Popover/Tooltip/HoverCard/Select/ContextMenu 改读派生值 |
| RadioGroupItem 内部原生 click 先于用户 onClick，无法 preventDefault | 已修复 | click/keydown 改 JSX 处理器 + callEventHandler，用户 preventDefault 可取消选中；omit onClick/onKeyDown，删除原生监听 |
| Positioner strategy 是 options 的可写信号镜像 | 已修复 | 改 `createMemo(() => unwrap(options.strategy))`，删除 setStrategy 与 update 内写回 |
| Positioner 祖先链 getComputedStyle 每帧重复 | 部分修复 | overflow/containingBlock 的 getComputedStyle 加帧内缓存（rAF 失效 + style/class 属性变化立即失效）；同一帧多次 update 复用，跨帧仍重新计算 |
| Positioner update 与 effect 两处重复空元素 reset | 已修复 | effect 统一调用 update()，由 update 单独处理空元素 reset；update 注释明确只能在事件/effect apply 调用 |
| Positioner autoUpdate 无 SSR 守卫、window/visualViewport 不可关、跨 realm 误判 | 已修复 | 加 window/document 缺失 no-op；instanceof Element 改 nodeType 判断；新增 windowResize/visualViewport 开关 |
| positioner 测试未接 Solid 诊断守卫 | 已修复 | positioner vitest.setup 引入根 tests/utils/diagnostics，positioner 245 tests 在零未登记诊断下通过 |
| positioner 文档与实现漂移 | 已修复 | docs/positioner 补细粒度访问器、strategy 派生、update 调用契约、containingBlockOffset 顺序、autoUpdate 开关/SSR/跨 realm 说明 |
| size.apply 中途改尺寸后，后续 middleware 仍用旧 rect | 已修复 | apply 只执行一次；测量到 floating 尺寸变化时返回 reset，整轮 middleware 用新 rect 重算 |
| reset 超过上限后仍记录本轮 reset data | 已修复 | computePosition 在超过 MAX 时不再合并该 middleware 的 data，并清掉同名旧 data，避免 flipped 等标记与最终 placement 不一致 |
| flip 能力边界 / 虚拟元素坐标语义未文档化 | 已澄清 | docs/positioner 补 flip 只翻主轴一次、边界与 fallbackPlacements 规则；补虚拟元素坐标需调用方 update() 的契约 |
| QuestionnaireChoice defaultChecked 两个 effect 订阅同一 accessor | 已修复 | 合并为一个 effect，同时 registerAnswerSelection + setAnswerDefault；长问卷 2N relay 降为 N |
| questionnaire.registry 可变数组 + version signal，items() 返回同一引用 | 已修复 | 改为函数式 setter 的 signal，每次注册/注销返回新数组，下游 memo 不再被 === 相等门吞掉 |
| Carousel 用影子 count 模拟同步 setter | 已修复 | registerItem 改函数式 setItemCount(c=>c+1/减一)，同一 tick 连续注册由 setter 合并；新增计数用例 |
| Carousel visibleCount 在 useCarousel 与 CarouselItem 重复实现 | 已修复 | context 暴露 visibleCount，CarouselItem 只消费；两边取整/下限语义统一 |
| Carousel orientation 只在 onSettled 读，运行时切换后按旧轴测量 | 已修复 | useItemSizeMeasure 改 createEffect，orientation 变化时重新测量并重建 ResizeObserver |
| Combobox 宽度用同步 getBoundingClientRect | 已修复 | 增加 matchWidth middleware，样式改读 pos.matchWidth()，删除 reference gBCR 读取；补内容宽度用例 |
| Select itemAlign 每帧 getComputedStyle 读 border 宽度 | 已修复 | border 宽度按滚动容器身份缓存，重复定位只读一次；新增复用 middleware 的调用次数用例 |
| ScrollArea 每次 scroll 写两个新 metrics 对象，纵向滚动也通知横向 | 已修复 | 两个 signal 加字段 equals；新增“仅纵向滚动时横向引用不变”用例 |
| message-scroller visibleMessageIds 每帧新数组、必通知 | 已修复 | signal 加数组元素 equals；可见集合未变化时保留原引用，新增用例 |
| message-scroller contentBottom 每帧遍历全部行取 rect | 已修复 | 从最后一行向前找首个正高度行，常见路径 O(1)；尾部未测量占位不会把底边算成 0 |
| carousel DESIGN 仍描述“函数式 setter 不含前一次写入” | 已澄清 | DESIGN.md 改为函数式 setter 合并同 tick 写入，并记录 visibleCount 单一来源 |
| Tabs 每个 trigger 的 tabindex 都全表 find/some | 已修复 | 组级 enabledTriggers / firstEnabledValue / usableValues memo；isFirstEnabled/isUsable 变 O(1) |
| Calendar 翻月重建全部 42 格，注释声称的 Index 槽位复用已失效 | 已修复 | 以 ISO 日期缓存 DayCell、以周首日缓存整周数组；翻月时重叠日期复用同一 DOM；新增节点身份用例 |
| Questionnaire/QuestionnaireItem 用 children(() => untrack(...)) 冻结 children | 已修复 | 改 children(() => props.children)；动态 children 可更新，补根与 Item 两个响应式用例 |
| RadioGroupItem 仍用 effect 写 tabIndex | 已修复 | 删除元素 signal/effect，tabindex 直接读组级 tabStop memo；item 不再做 DOM 写 |
| Toggle 手写 bound-handler 分发，只认数组形态 | 已修复 | onClick 改用 callEventHandler；补 [handler, data] 绑定形式用例 |
| Calendar 多月视图每月各渲染一对同 aria 导航按钮 | 已修复 | CalendarMonth 新增 showNavigation，Calendar 只让第一个月渲染导航；补“只有一组按钮”用例 |
| DialogSurface 自留一份 EXIT_FALLBACK_MS | 已修复 | 改为从 hooks/usePresence 导入共享常量，退场兜底时长单一来源 |
| SidebarMenuButton 用 hidden 隐藏 TooltipContent 代替 Tooltip disabled | 已修复 | Tooltip 直接 disabled（展开/移动端/tooltip 缺失）；不再渲染后手动 hidden |
| Image LCP 追踪在 memo compute 里执行 | 已修复 | getImgProps 只产出 meta.lcp，Image 用 createEffect 上报；memo 不再执行 LCP 副作用 |
| Select defaultValue 初始快照未用 untrack，与其他组件不一致 | 已修复 | createSignal(untrack(() => props.defaultValue))，明确一次性快照语义 |
| ComboboxItem hover 用 filteredItems().indexOf 全表扫描 | 已修复 | 根组件维护 filteredIndex Map，item hover 通过 getItemIndex O(1) 定位 |
| Positioner arrow 中间件数据未暴露 | 部分修复 | Positioner 新增 arrow 访问器（x/y/side），docs 同步；TooltipArrow 仍未消费该数据 |
| Accordion/AccordionItem 仍各自 createContext<T\|null> + 英文错误 | 已修复 | 改用 createRequiredContext；错误改中文并带组件名，调用方显式传消费者名 |
| Tabs/Carousel context 仍各自 createContext<T\|null> | 已修复 | 改用 createRequiredContext；错误统一 `<X> 必须渲染在 <Provider> 内部`，测试同步 |
| Slider/Progress/Avatar/Collapsible context 仍各自 createContext<T\|null> | 已修复 | 四个 context 迁到 createRequiredContext，错误统一中文格式，测试同步 |
| Dialog/Sidebar/ScrollArea/TabsList context 仍各自 createContext<T\|null> | 已修复 | 四个 context 迁到 createRequiredContext，错误统一中文格式，测试同步 |
| DialogContent/TimePicker context 仍各自 createContext<T\|null> | 已修复 | 迁到 createRequiredContext；TimePicker 保留动态消费者名，测试同步 |
| ContextMenu 打开后用 queueMicrotask 聚焦/高亮，无 cleanup 契约 | 已修复 | setupOnOpen 改 onFlush：本轮写入提交后聚焦，仍早于 paint；362 个菜单用例通过 |
| Questionnaire 末题提交用 queueMicrotask | 已修复 | skipCurrent 的 requestSubmit 改 onFlush；聚焦微任务因依赖子项挂载时序暂保留并加注释 |
| ContextMenu 无指针坐标时用 effect 回写 trigger 中心 anchor | 已修复 | 改为 fallbackAnchor memo + resolvedAnchor 派生；首帧即可渲染，无二次渲染 |
| message-scroller contentBottom 每帧 getComputedStyle 读 padding | 已修复 | padding 按 content 元素缓存，重复测量只读一次；新增调用次数用例 |
| ToggleGroup 每个 item 的 tabindex 都全表 find/some，选中态读整 value 数组 | 已修复 | enabled/usable 组级 memo + pressedFlags projection；item 只读自己的 key |
| Questionnaire 导航聚焦微任务无取消，快速连续导航可能被旧目标抢焦点 | 已修复 | 聚焦 ticket：只有最后一次 schedule 的微任务执行；不因无关 effect 重跑误取消 |
| autoUpdate 祖先 scroll 直连 update，一帧多次滚动重复测量 | 已修复 | 祖先 scroll 用 rAF 合并，一帧最多 update 一次；cleanup 取消未执行帧 |
| ContextMenuSub 注释仍用 Solid 1“写信号同步刷新 effect”解释顺序 | 已澄清 | 改为 staged writes/flush 提交语义；顺序用于最终 reason 与 openPopupState 配对 |
| positioner 文档未说明 scroll 已 rAF 合并 | 已同步 | autoUpdate 祖先 scroll 行为按第一百零九批实现更新 |
| message-scroller 首可见行每帧从第 0 行全扫 | 已修复 | prependAnchor 记录 index；滚动时从上次锚点按方向继续扫描，hint 失效才回退全扫 |
| Image dev 校验在 getImgProps memo compute 里执行 | 已修复 | getImgProps 支持 deferDevChecks，Image 在 effect 中执行校验；attrs 计算仍保持纯派生 |
| resizable 初始化微任务卸载后仍可能写状态 | 已修复 | lifecycle 增加 dispose；group onSettled 返回 cleanup；微任务/register 均检查 disposed |
| Positioner 每次 update 沿祖先链重找包含块 | 已修复 | findContainingBlockAncestor 缓存结果并校验路径节点的 parent/style/class；同一 floating 重复调用只测量一次 |
| Dialog 自维护 show/animationDone + animationend，第 4 份 Presence | 已修复 | Dialog 改用共享 usePresence，surface 注册到 context；Surface 删除兜底 effect 与内部 setShow |
| Drawer 退场兜底再写一份 300ms | 已修复 | 改为导入 hooks/usePresence 的 EXIT_FALLBACK_MS |
| Drawer 自维护 show/animationDone + transitionend，第 3 份 Presence | 已修复 | usePresence 新增 waitFor="transition"；Drawer 的 show 改由 usePresence 派生 |
| Drawer 迁移后仍保留兼容 no-op setShow 契约 | 已清理 | 删除 context setShow 与 Content 调用；测试改为只断言 restoreFocus |
| PaginationLink 非响应式 omit 透传 | 误报澄清 | 新增 href 响应式回归用例；omit 视图经 JSX spread 后仍随 signal 更新，无需改源码 |
| 验证 | 通过 | check:ci / test:coverage / check:branches / build / check:build 全绿（SSR 12/12） |

> 第三批候选：ImagePreload SSR/useHead（需先确认 useHead 对动态 link 的清理语义）、Calendar 网格键盘/roving、data-table selection projection/表头身份、Select/Combobox 注册表、context 包装与 ref shim、hydration 测试、CI paths/守卫升级。

---

## 目录

- [0. 结论摘要](#0-结论摘要)
- [1. 审查范围、基线与方法](#1-审查范围基线与方法)
- [2. Solid 2 语义检查表](#2-solid-2-语义检查表本报告的统一判据)
- [3. P0：SSR 渲染期访问 document](#3-p0ssr-渲染期访问-document发布阻断)
- [4. P1：行为缺陷与系统性问题](#4-p1行为缺陷与系统性问题)
- [5. P2：系统性模式与组件级中优先级问题](#5-p2系统性模式与组件级中优先级问题)
- [6. P3：低风险质量项](#6-p3低风险质量项按组汇总)
- [7. 组件矩阵（60 个）](#7-组件矩阵60-个)
- [8. 与 shadcn / Base UI 的功能对齐](#8-与-shadcn--base-ui-的功能对齐复刻功能而非-api)
- [9. 修复路线图](#9-修复路线图按依赖收益风险排序)
- [10. 验证与回归建议](#10-验证与回归建议)
- [11. 附录](#11-附录)

---

## 0. 结论摘要

### 0.1 总判断

**API 层面的迁移已经完成，惯用法层面的迁移只完成了一半左右。**

仓库确实做到了：Solid 2 的破坏性 API 全部替换（`splitProps`/`mergeProps`/`onMount`/`classList`/`<Dynamic>`/`solid-js/web` 等零残留，机械守卫 `check:solid2` 通过）；93 处 `createEffect` 全部是两段式且 compute 无写入；44 处 `onSettled` 基本承担了挂载/清理职责；没有 `createRoot`/`runWithOwner`/`batch`/`createResource`/`Suspense` 等旧范式。

但仍有四类系统性问题，使代码在 Solid 2 下**能用、却不原生**：

1. **`splitProps` 时代的物化模板被整体保留**：`const others = createMemo(() => ({ ...omit(props, ...) }))` 共 **233 处**，占全部 `createMemo`（382）的 61%。它把 Solid 2 专门优化的 `OmitView` 降级成普通对象，抵消了 JSX spread 的 `OmitView` 快路径，并为每个组件实例多加一个宽依赖 memo。
2. **派生状态仍用 effect / 微任务回写**：Tabs 高亮、Combobox activeIndex、data-table 页码、Carousel itemCount、Resizable 初始化、Questionnaire 默认值等，仍是 Solid 1 的“compute 读、apply 写回本地信号”心智；部分还叠加 `queueMicrotask` 排序、手写版本号失效边、手工计数器等兼容补丁。
3. **注册表模型是“根信号广播 + 每 item effect”**：Select/Combobox/ToggleGroup/RadioGroup/Tabs/菜单/Toast 等大量使用数组信号注册 + 全表广播，造成 O(n²) 挂载、O(n) 扇出与首帧无 roving 语义；Solid 2 的 `createProjection`、`createStore`（draft-first）、`createSignal(fn)` 可原位替代。
4. **SSR 冒烟给出虚假安全感**：`check-ssr` 只 import 63 个入口并渲染 7 个代表性组件，**不覆盖 Drawer / DatePicker / PopoverContent**；实测这些入口在 `renderToString` 下直接抛 `ReferenceError: document is not defined`。这是本轮唯一的 P0 级发现。

此外，测试层 **454/459 个测试文件 import `flush`，共 10,105 次 `flush()` 调用**；它既反映实现时序依赖，也在固化“当前实现恰好两拍完成”的断言方式。

### 0.2 Solid 2 原生化成熟度（审查估计）

| 维度 | 估计 | 依据 |
| :--- | :---: | :--- |
| API / 导入层迁移 | 5/5 | 机械守卫零违规；全仓无 Solid 1 遗留导入与废弃 API |
| 效果两段式与写入边界 | 4/5 | 93 个 `createEffect` 全部两段式、compute 零写入；仍有 53 个 apply 写状态，其中约 10 个是派生回写 |
| 派生原语使用 | 2/5 | `createSignal(fn)` **0** 处、`createProjection` **0** 处、`onFlush` **0** 处；233 处 memo-omit 反向抵消 spread 优化 |
| 异步模型 | N/A | 本库是展示/交互组件库，无数据获取；但 ImagePreload 的 SSR 预加载、Toast/MessageScroller 的异步时序仍用 Solid 1 式计时器 |
| 生命周期 / 清理 | 3.5/5 | 44 处 `onSettled`、1 处 `onCleanup`，整体 owner 意识强；Toast swipe 全局监听无 teardown 是漏点 |
| SSR / hydration | 1.5/5 | 有 server 构建与 import 冒烟，但无 SSR 渲染矩阵、无 hydration 测试；Drawer/DatePicker 实测崩溃，ImagePreload 服务端不产出 preload |
| 性能 | 2.5/5 | 细粒度信号与 memo 密度高，但 memo-omit、整表广播、每帧布局读、scroll 热路径多次 O(n) 仍普遍 |
| 测试与守卫 | 3/5 | 覆盖率门禁极强、5090+ 用例；但 1 万次手动 `flush`、断言实现细节、守卫只做 7 条逐行正则，未覆盖上述模式 |

### 0.3 最高优先级发现（P0/P1）

| ID | 级别 | 域 | 位置 | 问题与后果 |
| :--- | :---: | :--- | :--- | :--- |
| S2-00-01 | **P0** | SSR | `src/hooks/useFocusTrap.ts:34`；`src/components/drawer/Drawer/Drawer.tsx:71` | 组件/hook 体在服务端读取 `document`，Drawer、DatePicker、任意含 PopoverContent 的页面在 `renderToString` 下崩溃 |
| S2-FORM-01 | P1 | 表单 | `src/components/switch/Switch.tsx:112-122` | 隐藏 input 只有受控 `checked` 绑定、无 change 接线：`<Label for>`、`form.reset()`、autofill 只改 DOM，signal/FormData 永久分裂；可见 switch 也无 `aria-labelledby` |
| S2-FB-01 | P1 | 反馈 | `src/components/toast/Toast/useToastSwipe.ts:47-70` | 滑动关闭在 window 挂 3 个指针监听，卸载/提前退场无 teardown；卸载后仍可回调 `onDismiss` 并在已销毁 owner 上排计时器写全局 store |
| S2-FB-02 | P1 | 反馈 | `src/components/toast/Toast/useToastLifecycle.ts:73-85,151-175` | 单一 `paused` 布尔共享 hover/focus/visibility 三源，任一源恢复即重启计时；悬停中失焦或切回标签页会把 toast 抽走 |
| S2-MENU-01 | P1 | 菜单 | `src/components/combobox/Combobox/Combobox.tsx:39-56,210-232` | 受控 `value` 外部改写时输入框文本不跟随，`ComboboxValue` 与输入框分叉；受控语义静默失效 |
| S2-display-02 | P1 | 数据 | `src/components/data-table/createRowModel.ts:61-77` | 页码收敛用 effect 回写；实测过滤时行数序列 `[0,11]`，先渲染空态再整页重建，行状态/焦点丢失 |
| S2-display-01 | P1 | 媒体 | `src/components/image/ImagePreload.tsx:35-37,85-103` | SSR 时直接 `return null`，`priority`/`preload` 在服务端静默失效；应改用 `@solidjs/web` 的 `useHead` |
| S2-nav-01 | P1 | 导航 | `src/components/tabs/Tabs/Tabs.context.tsx:97-108` | 高亮是 effect 回写的派生状态，且用全局 `document.activeElement.role` 判定；跨 tablist/程序化改 value 时高亮与 aria 失同步（EFFECT_RELAY_TEAR 形态） |
| S2-nav-02 | P1 | 布局 | `src/components/resizable/useResizablePanelGroup.ts:111-123`；`ResizableHandle/resizable.handle-drag.ts:94-108` | 每次 pointermove 都 `getComputedStyle` + `clientWidth`，而上一帧刚写过 store；等于每帧强制样式重算 + 强制布局 |
| S2-SYS-01 | P1 | 全仓 | 233 处 `createMemo(() => ({ ...omit(...) }))` | 把 omit 视图物化，抵消 spread 的 OmitView 快路径；每实例一个宽依赖 memo + 全量 props 快照，React 式“rest props 对象”残留 |
| S2-SYS-02 | P1 | 工具 | `.github/scripts/check-ssr.mjs`、`check-solid-apis.mjs` | SSR 冒烟覆盖 7/60 组件且全部为关闭态；Solid 2 守卫只做 7 条逐行正则，无法拦截上述所有模式——本轮 P0/P1 因此全部漏过 |
| S2-POS-01~03 | P1 | 定位 | `packages/positioner/src/create-positioner.ts:134-161` 等 | autoUpdate 订阅被配置依赖反复重建；每次 update O(祖先深度) getComputedStyle；middlewareData 每次新对象造成消费者 fan-out |
| S2-INFRA-02~04 | P1 | 工程 | `check-ssr.mjs`、`pr-check.yml`、`check-branches.mjs` | 零 hydration 测试；PR CI paths 漏构建/文档/dev 配置可零检查合入；check-branches 起始行正则豁免跨行分支且 positioner 无精确门禁 |
| S2-overlay-02 | P1 | 浮层 | `src/components/dialog/DialogSurface/DialogSurface.tsx:16-25` | 手写 `cachedChildren` 冻结 children 首次求值；Dialog/Sheet 的条件/函数 children 永不更新 |
| S2-DT-02 | P1 | 日期 | `src/components/date-picker/DatePicker/DatePicker.tsx:121` | `showOutsideDays={props.showOutsideDays}` 显式 undefined 击穿 Calendar 默认 true：DatePicker 默认隐藏非本月日期 |
| S2-DT-03 | P1 | 日期 | `src/components/calendar/Calendar/CalendarMonth.tsx:129-157` | Calendar 无 role=grid/roving/键盘矩阵；44 个 Tab 停靠点、日按钮 aria-label=null |

### 0.4 三个根因

1. **迁移是“机械替换”而非“模型重写”**：`splitProps` → `omit` 被逐点改成 memo 包对象；`onMount` → `onSettled` 被逐点替换；`createEffect` 被逐点拆成两段。API 对了，但 Solid 2 的目的——用派生原语替代手工同步、用 owner 替代手工生命周期——没有落地。
2. **仓库已有正确的“局部范式”，但未推广**：`Select` 已经用 `createStore` 并注释引用 `IMMUTABLE_UPDATE_IN_STORE`；`ToggleGroup` 的 tabindex 已是派生式；`Spinner` 已经直接 spread `omit` 视图。说明团队知道正确写法，缺的是统一约定与机械检查。
3. **门禁奖励“能跑”而不是“原生”**：两级覆盖率 + 分支门禁极强，但 SSR 冒烟只验证“不崩的 7 个组件”，机械守卫只验证“没有旧 API 字符串”。没有针对 Solid 2 诊断码（EFFECT_RELAY_TEAR / STRICT_READ_UNTRACKED / REACTIVE_WRITE_IN_OWNED_SCOPE / HUGE_FAN_OUT / WIDE_SCOPE_DEPS）的门禁。

### 0.5 给决策者的建议

- **不要回滚迁移**：API 层已经干净，回滚成本远大于原生化。
- **先修 P0 与 P1 的 5 个行为缺陷**（SSR、Switch、Combobox、Toast×2），它们是用户可感知的正确性问题。
- **把 233 处 memo-omit 当成一次机械重构**（可 codemod + 类型/测试护卫），预期收益最大、风险最低。
- **用 Solid 2 官方原语替换三类兼容层**：`onFlush`（事件写）、`createProjection`/store（注册表/选择）、`createSignal(fn)`（受控种子值）；每类先做一个组件试点，再批量推广。
- **把 SSR 与 diagnostics 变成门禁**：SSR 渲染矩阵覆盖 60 个根组件、hydration 冒烟、测试环境开启 Solid 诊断并 fail on code。

---

## 1. 审查范围、基线与方法

### 1.1 范围

| 范围 | 规模 | 说明 |
| :--- | :--- | :--- |
| 组件 | 60 个目录 / 37,374 行 / 1,214 个 `.ts(x)` | `src/components/*`，含 styles、types、context、hooks、DESIGN.md |
| 定位引擎 | 17 个文件 / 1,480 行 | `packages/positioner/src` |
| 跨组件基础设施 | utils 10 文件、hooks 7 文件、types 2 文件 | `src/utils`、`src/hooks`、`src/types` |
| 测试 | 473 个文件 / 97,552 行（组件 459 + positioner 14） | `tests/`、`packages/positioner/tests/` |
| 文档 | 20 份组件文档、31 份 DESIGN.md、60 个 dev 示例 | `docs/`、`src/components/*/DESIGN.md`、`dev/examples/` |
| 构建 / CI | vite 4 配置、6 个检查脚本 | 客户端 + SSR + development 三份产物 |

### 1.2 审查方法

1. **对照官方文档与示例**：把 `solidjs/solid` 仓库的 `documentation/solid-2.0/`（01–12 + MIGRATION）与 `examples/` 稀疏克隆到 `/tmp/solid`，逐条提炼 Solid 2 语义；修复建议中的 API 全部先在安装版类型/实现中确认存在。
2. **AST 扫描**：用 `@typescript/typescript6` 对 1,214 个源文件解析，统计 `createEffect` 参数/写入、`createMemo` 形态、`createSignal` 种子、`createContext` 形式、ref 回调原语、组件体 DOM 访问、长函数、事件绑定形态等。
3. **运行时探针**：`renderToString` 逐个渲染组件根；在 jsdom + bun 浏览器条件下复现 `data-table` 过滤中间态、函数式 setter 累积语义、`onSettled` 父子顺序等。
4. **分组人工审查**：按 overlay / menu / form / nav / display / feedback / datetime / positioner / infra-tests 九个组逐文件阅读，统一模板产出发现，再在根层去重、定级、交叉验证。
5. **与既有报告去重**：先 grep `AUDIT_REPORT.md` 的相关条目；已修复项只补 Solid 2 角度，未修复项标“残留”。

### 1.3 基线门禁（本次实测）

| 命令 | 结果 | 备注 |
| :--- | :--- | :--- |
| `bun run check:ci` | 通过 | tsc 根 + positioner、Biome 1,753 文件、`check-solid-apis`、`check-docs` 全绿 |
| `node .github/scripts/check-ssr.mjs` | 通过 7/7 + 63 入口 import | **只渲染 Button/Input/Checkbox/Accordion/Tabs/Select(关闭)/Card**；Drawer/DatePicker 崩溃未被覆盖 |
| 覆盖率 | 既有报告记录 99.9% / 93%+ | 本轮不重复跑全量；审查以源码/探针为准 |

### 1.4 关键扫描数据

| 指标 | 数值 | 解读 |
| :--- | ---: | :--- |
| `createEffect` | 93 | 全部 2 参数；compute 写入 0 处；apply 写状态 53 处（含计时器/监听器，非全是回写） |
| `createMemo` | 382 | 其中 memo-omit **233**、返回对象字面量 234；`prev` 形式 5 |
| `createSignal` | 189 | `createSignal(fn)` 派生形式 **0**；`createSignal(untrack(...))` 种子 21 |
| `createStore` | 5 文件 | 仅 resizable / toast / tabs / accordion / select |
| `onSettled` | 44 | 挂载/注册/清理主通道；`onCleanup` 仅 1 处（Carousel 触摸拖拽，合法） |
| `untrack` | 58 | 绝大多数是合法初始化/ref 转发；少数是 ref 兼容 shim 的消音 |
| `createContext` | 37 | 30 个 `T | null` 默认值；22 个 `useXxxContext` 包装 + 21 条自定义中文抛错 |
| `createRefEffect` / `mergeRefs` / `forwardRef` | 34 / 14 / 12（调用点） | Solid 2 ref 语义适配层；官方推荐两段式 ref 指令工厂/原生 ref 数组 |
| memo-omit 覆盖率 | 233 处 / 253 个 import `omit` 的文件 | 几乎所有展示/表单子组件都有一份 |
| 新原语采用 | `onFlush` 0、`createProjection` 0、`createSignal(fn)` 0、`useHead` 0、`isHydrating` 0、`Repeat` 0、`Reveal` 0 | 并不意味着全部适用，但 `onFlush`/`createProjection`/`createSignal(fn)`/`useHead` 在本库有明确用例 |
| `queueMicrotask` / `rAF` / `setTimeout` | 5 / 19 / 18 | 部分合理（滚动调度），部分是生命周期模拟 |
| `getComputedStyle` | 12 处 | 其中 2 处在拖拽热路径（Resizable / Select 对齐） |
| 测试 `flush()` | 454 个文件 / 10,105 次 | 测试与 Solid 2 批处理时序强耦合 |
| `biome-ignore` / `as any` / `@ts-ignore` | 34 / 1 / 1 | 类型卫生整体很好；34 条 ignore 需逐条复核 |

### 1.5 严重度定义

- **P0**：在 Solid 2 运行时/SSR 下必然崩溃、泄漏或交互阻断，发布阻断。
- **P1**：响应式结果错误、公开 API 静默失效、可感知的行为/性能缺陷、关键无障碍问题。
- **P2**：Solid 2 原语可显著简化/提速的兼容层、系统性模式、结构性维护风险。
- **P3**：风格、注释、文档漂移、低风险清理、测试质量。

### 1.6 审查限制

- 未做真实浏览器像素级/布局级 e2e；涉及滚动、动画、resize 的性能判断以代码路径 + 探针为主，个别标“疑似”。
- 组件矩阵中的 1–5 分是“Solid 2 原生度”估计，不是缺陷数量；评分依据见各组报告。
- 本轮不修改源码；所有修复均为建议与代码骨架，落地时需按仓库门禁单独 PR。

---

## 2. Solid 2 语义检查表（本报告的统一判据）

下表把本报告反复使用的判据集中列出；每条都给出官方依据、本仓库命中情况。完整文档摘要在 `/tmp/solid2/RUBRIC.md`（审查过程产物），正式引用以 `documentation/solid-2.0/` 为准。

| # | 规则 | 错误写法（Solid 1 心智） | 正确写法（Solid 2） | 依据 | 本仓库命中 |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | setter 不同步可见，默认 microtask 批处理 | `setX(1); x()` 立即读；手写 batch | 读发生在 flush 后；必要时 `flush()` | 01 §flush and microtask batching；MIGRATION §Batching & reads | 未发现相邻 read-after-write；但 10,105 次测试 flush 反映时序耦合 |
| 2 | 效果两段式，compute 只读、apply 做副作用 | 单函数 effect 里读 + 写 DOM/信号 | `createEffect(compute, apply)`；cleanup 由 apply 返回 | 01 §Split tracking from effect | 93/93 两段式；53 个 apply 写状态（多数是监听/计时器，少数是回写） |
| 3 | effect 不比较值；要跳过未变化用 memo 前置 | effect 里 `if (next === prev) return` | `createMemo` 默认 `===` 相等门；或 `createSignal(..., { equals })` | 01 §Split tracking from effect | Tabs/Combobox/data-table 等直接 effect 回写，未加相等门 |
| 4 | owned scope 禁止写信号 | 组件体 / memo 内 set；用 `untrack` 绕过 | 写入放事件或 `onSettled`；确需内部写用 `ownedWrite` | 01 §No writes under owned scope；诊断 `REACTIVE_WRITE_IN_OWNED_SCOPE` | 静态扫描 0 处组件体 setter、0 处 `untrack(set...)`；此项做得好 |
| 5 | 顶层响应式读取必须显式 | 组件体 `const t = props.title`；控制流回调体直接读 | JSX / memo / effect compute 内读；确需一次性用 `untrack` | 01 §Strict top-level access；诊断 `STRICT_READ_UNTRACKED` | 21 处 `createSignal(untrack(...))` 种子 + 58 处 untrack；`createSignal(fn)` 0 处（官方推荐形态未采用） |
| 6 | `onSettled` 替代 `onMount`，可返回 cleanup | onMount + 独立 onCleanup | `onSettled(() => { setup; return teardown })` | MIGRATION §Effects/lifecycle；01 §createTrackedEffect and onSettled | 44 处 onSettled；1 处 onCleanup（合法）；整体良好 |
| 7 | `onFlush` 把写从别人的 async hold 中拆出 | 事件里先 setState 再调用户 async 回调 | `onFlush(() => setState(...))`，再调用户回调 | 01 §Keeping a write out of another update's hold | **0 处**；11 个 `onOpenChange` + 12 个 `onValueChange` + 15 个 checked/pressed 回调都可能踩到 |
| 8 | ref 回调无 owner；用两段式指令工厂或 onSettled | ref 回调里 onCleanup / 创建原语 | 工厂 setup 阶段建原语，apply 只捕获元素 | 07 §Directives via ref；MIGRATION §Ref callbacks；诊断 `CLEANUP_IN_FORBIDDEN_SCOPE` / `PRIMITIVE_IN_EFFECT_CALLBACK` | 34 处 `createRefEffect` shim（signal+effect 中转），12 处 `forwardRef`、14 处 `mergeRefs`；无 ref 内 onCleanup（好） |
| 9 | 异步用 async computation + Loading/Errored/isPending/latest | createResource + Suspense + 手写 loading 状态 | async memo + `<Loading>`；`isPending`/`latest`/`resolve`；`action`/optimistic | 05、06 全文；MIGRATION §Async | 本库无数据获取，多数不适用；但 ImagePreload 的 SSR head、Toast/Scroller 的异步时序仍用旧手法 |
| 10 | store draft-first；用 projection 处理 keyed 扇出 | 不可变数组信号 + 每 item 读整表 | `setStore(s => s.items.push(x))`；`createProjection`；`reconcile` | 04 §merge/omit、Derived stores；诊断 `IMMUTABLE_UPDATE_IN_STORE` / `HUGE_FAN_OUT` | 5 个 store，整体仍以数组信号注册表为主；`createProjection` 0 处 |
| 11 | 控制流：For/Repeat/dynamic；函数 children 可收 accessor | `Array.from({length}).map`；`.map` 里建 DOM；Index | `<For each>` / `<Repeat>`；`dynamic()`；JSX 里读 accessor | 03；MIGRATION §List rendering、§Dynamic | `For` 13 处、`keyed` 2 处；`Repeat` 0；`FieldError`/`CarouselDots` 仍有 `.map`；`dynamic` 25 处（采用度高） |
| 12 | DOM：class 对象/数组；事件 camelCase；不手写 classList | `classList=` / `on:` / 小写 `onclick` | `class={[...]}` / `onClick` | 07 §Attributes & events；MIGRATION §DOM | 0 处旧写法；class 对象/数组已统一 |
| 13 | Context 即 Provider；无默认 context 返回 T，无需包装 | `createContext<T | null>(null)` + `useXxxContext` 抛错 | `createContext<T>()` + `useContext` 直接返回 T | 02 §Context；MIGRATION §Context | 30 个 `| null` 默认 + 22 个包装 hook；属可直接瘦身的兼容层 |
| 14 | SSR：用 `useHead`/`isHydrating`/`isServer`，渲染期不碰 DOM | 组件体 `document.*`；客户端 effect 管 head | `useHead`；`isHydrating()`；`isServer` 分支 | 07、09、12；`@solidjs/web` 类型 | 0 处 useHead / isHydrating；2 处组件体 document（本轮 P0） |
| 15 | diagnostics 是缺陷/成本信号 | 忽略 console [CODE] | 修复 EFFECT_RELAY_TEAR / HUGE_FAN_OUT / WIDE_SCOPE_DEPS 等 | 08 全文；`skills/reactivity-diagnostics` | 测试仅守卫 `[CODE]` 文本；未开启 attribution/诊断门禁，上述模式均未被拦截 |

> 结论：规则 1、2、4、6、12 执行良好；规则 3、5、7、8、10、13、14 存在系统性欠账；规则 9 多数不适用；规则 15 是工具缺口。

---

## 3. P0：SSR 渲染期访问 document（发布阻断）

### S2-00-01 组件/hook 体读取 document，服务端直接崩溃

**位置**：

- `src/hooks/useFocusTrap.ts:34`：`let previousFocus: HTMLElement = document.body;`（hook 在组件体调用时求值）
- `src/components/drawer/Drawer/Drawer.tsx:71`：`let previouslyFocused: HTMLElement = document.activeElement as HTMLElement;`

**现象（实测）**：

`bun run check:ci` 与 `check-ssr` 全绿，但对 `dist/server` 产物做真正的 `renderToString`：

~~~
$ node --input-type=module -e 'import { renderToString } from "@solidjs/web"; ...'
Drawer      THREW ReferenceError document is not defined
DatePicker  THREW ReferenceError document is not defined
~~~

DatePicker 的调用栈：

~~~
ReferenceError: document is not defined
    at useFocusTrap (dist/server/hooks/useFocusTrap.js:17:22)
    at useDialogFocus (dist/server/components/dialog/DialogSurface/useDialogFocus.js:5:9)
    at PopoverContent (dist/server/components/popover/PopoverContent/PopoverContent.js:152:28)
    at DatePicker (dist/server/components/date-picker/DatePicker/DatePicker.js:247:74)
~~~

**影响面（两组独立复现，结论一致）**：

- **Drawer** 根组件无条件执行第 71 行 → 任何 SSR 渲染的 Drawer 整棵树失败；
- **Dialog / AlertDialog / Sheet / Popover** 的 `DialogSurface` 在组件体无条件调用 `useDialogFocus`（`:39`）→ 即使 `open=false`、内容未挂载也崩；
- **DatePicker / TimePicker** 无条件渲染 PopoverContent → 任何 SSR 页面里的日期/时间选择器崩；
- 未来任何首屏服务端渲染的 PopoverContent 同样踩中。

overlay 组的实测输出：`Dialog / Drawer / Popover / Sheet / AlertDialog` 均 `THREW ReferenceError: document is not defined`（Tooltip/HoverCard 因路径不同 OK）；datetime 组额外复现 `DatePicker / TimePicker`。`check-ssr` 恰好只测关闭态 Dialog/Select/Popover 三个非浮层代表，所以没有暴露。

**修复（最小、可立即合入）**：

1. `useFocusTrap`：把 `previousFocus` 改为 `HTMLElement | undefined`，只在 effect apply（仅客户端运行）里赋值；`restoreFocus` 防御 `document`：

~~~ts
let previousFocus: HTMLElement | undefined;

const restoreFocus = () => {
  const target = previousFocus;
  previousFocus = undefined;
  if (target && target.isConnected) target.focus({ preventScroll: true });
};

createEffect(
  () => open(),
  (isOpen) => {
    if (!isOpen) return;
    previousFocus = document.activeElement as HTMLElement | undefined;
    return options.restoreFocus === false ? undefined : restoreFocus;
  },
);
~~~

2. `Drawer`：`let previouslyFocused: HTMLElement | undefined;`，赋值只保留在 effect apply 内（第 89 行本来就在 effect 里，安全）。

3. **门禁升级**（否则同类问题会再次回归）：

- `check-ssr.mjs` 增加“全组件渲染矩阵”：对 60 个根组件分别以关闭态 + 有意义的打开态渲染；必须包含 Drawer、DatePicker、PopoverContent、DialogSurface(open)、SheetContent(open)、ComboboxContent、Toaster + Toast。
- 增加 hydration 冒烟：`renderToString` 后用 `hydrate` 挂载同一棵树，断言无 warning、无 hydration mismatch。
- 增加静态 AST 规则：组件/hook 函数体顶层出现 `document.*` / `window.*` 且无 `typeof` 守卫即失败（本轮 85 处原始命中中真正的顶层访问只有这 2 处，规则可精确到“函数体直接语句/变量初始化器”）。

**置信度**：已确认（可复现崩溃 + 调用栈）。

---

## 4. P1：行为缺陷与系统性问题

### S2-FORM-01 Switch 的隐藏 input 受控绑定没有 change 接线

**位置**：`src/components/switch/Switch.tsx:112-122`（隐藏 input）、`:75-100`（可见 span）。

**现状**：

~~~tsx
<input
  id={merged.id}
  type="checkbox"
  checked={checked()}
  name={merged.name}
  value={merged.value}
  class="sr-only"
/>
~~~

只有单向 `checked` 绑定，没有 `onChange`；可见 `span[role=switch]` 也没有 `aria-labelledby`。

**为什么在 Solid 2 下是必然缺陷**：`checked={x()}` 只在绑定重跑时写 DOM，不会从 DOM 回读；`<Label for>` 的点击由浏览器原生转发给隐藏 input，DOM 的 `checked` 同步翻转，但 signal 不会因此变化，绑定也就不会重跑。于是出现：可见开关不动、`aria-checked`/`data-checked` 不动、FormData 却已变成 `on`；`form.reset()`、autofill、语音控制/自动化点击 label 走同一条路径。对照 `Checkbox` 已用 `onChange` 回读 `event.currentTarget.checked` 并写回，Switch 是唯一漏接的原生表单控件。

**影响**：shadcn 的标准用法 `<Label for="wifi">Wifi</Label><Switch id="wifi" />` 直接失效；读屏也拿不到 label（名字落在 `aria-hidden` 的 input 上，可见 role=switch 无名称）。这是公开 API 的静默失效，不是边缘场景。

**修复**（与 Checkbox 同构）：

~~~tsx
<input
  id={merged.id}
  type="checkbox"
  checked={checked()}
  onChange={(event) => {
    const next = event.currentTarget.checked;
    if (next === checked()) return;
    // 走与 click/keydown 相同的 toggle 语义；被 cancel 时把 DOM 写回模型值
    toggle(event, "press");
    event.currentTarget.checked = checked();
  }}
/>
~~~

可见 span 补：`aria-labelledby={hasUserLabel ? undefined : merged.id}`（仅当调用方没有 `aria-label`/`aria-labelledby` 时自引用）。更彻底的做法是采用 Base UI 结构：可见元素持有状态与 ARIA，隐藏 input 只做表单镜像与 change 事件源。

**置信度**：已确认（事件路径与 Solid runtime 行为确定）；建议补“label 点击 + form.reset + FormData”三条失败用例。

### S2-FB-01 Toast 滑动关闭的全局指针监听没有 owner 级 teardown

**位置**：`src/components/toast/Toast/useToastSwipe.ts:47-70,90-106`；调用点 `Toast.tsx:59-64`。

**现状**：`onPointerDown` 在 `window` 上挂 `pointermove` / `pointerup` / `pointercancel`，只有 `reset()`（正常松手或方向白名单拒绝）会解绑。组件卸载、toast 提前退场、Toaster 被路由卸载时都不会调用 `reset()`；该文件没有任何 `onSettled`/`onCleanup`/`isDisposed` 守卫。

**影响**：卸载后再松手仍会执行 `options.onDismiss()` → `close()` → 在已销毁 owner 上 `setTimeout` 写全局 store；若同 id toast 在 200ms 内被重新创建，会被这次延迟移除误删。残留监听闭包还会一直持有 store proxy 与 DOM 元素。

**修复**：hook 在组件体调用、有 owner，直接注册卸载清理：

~~~ts
onSettled(() => () => { cleanup(); session = undefined; });
~~~

并在 `onPointerUp` 触发 `onDismiss` 前用 `isDisposed()` 或显式 session 存活标志守卫；`cleanup` 本身保持幂等。

**置信度**：已确认（无卸载路径）；探针：render Toast → pointerdown → unmount → 触发 pointerup，断言 store 不再变化。

### S2-FB-02 Toast 暂停态用单一 paused 布尔共享三个暂停源

**位置**：`src/components/toast/Toast/useToastLifecycle.ts:73-85,98-109,151-175`；`Toast.tsx:102-105`。

**现状**：hover、focusin/out、`visibilitychange` 三个暂停源共用一个 `paused` 布尔；`resume()` 不检查其它源是否仍在暂停，`pause()` 也不记录来源。auto-close effect 每次重跑还会执行 `paused = false` 并按完整 `delay` 重排 timer，而它的 compute（`snapshotToast`）会读 `delete/type/duration/onDismiss/onAutoClose`——任一字段变化都会重跑，并隐式清掉 hover 暂停。

**影响**：鼠标悬停读长文案 → Tab 把焦点移出 → 计时器重启，toast 在指针仍悬停时被抽走；悬停中切走标签页再切回同样触发。现有测试只覆盖“单一暂停源”路径，故全绿。

**修复**：暂停源集合 + memo 收窄 effect 依赖：

~~~ts
const pauses = new Set<"hover" | "focus" | "hidden">();
const delay = createMemo(() => toast().duration ?? fallback() ?? TOAST_LIFETIME);
const syncTimer = () => {
  clearTimer();
  if (pauses.size || deleted() || loading()) return;
  startedAt = Date.now();
  timer = setTimeout(onAutoClose, remaining);
};
createEffect(delay, (d) => { remaining = d; syncTimer(); return clearTimer; });
const pause = (src) => { pauses.add(src); remaining -= Date.now() - startedAt; syncTimer(); };
const resume = (src) => { pauses.delete(src); syncTimer(); };
~~~

**置信度**：已确认（状态机推导）；补“hover 后 focusout”“hover 后 visibilitychange”两条用例。

### S2-MENU-01 Combobox 受控 value 被外部改写时输入框文本不跟随

**位置**：`src/components/combobox/Combobox/Combobox.tsx:39-56,210-232`；`ComboboxInput.tsx:88`。

**现状**：`value()` 由受控 prop 派生，但 `inputValue` 是 `createSignal(untrack(initialValue))` 的一次性种子，只有 `selectItem` / `onInput` / `clear` 会写；代码中不存在 `props.value` → `setInputValue` 的路径。

**影响**：外部重置、URL 恢复、异步加载后设置 `value` 时，`ComboboxValue` 显示新值而输入框仍是旧文本（或空串）；用户再输入会把错误文本当过滤词。单选的“输入框即展示”形态直接显示错误状态。

**修复**（draft 覆盖 + 派生 inputValue）：

~~~tsx
const [draft, setDraft] = createSignal<string>();
const inputValue = createMemo(() => {
  const d = draft();
  if (d !== undefined) return d;
  const v = value();
  return v == null || Array.isArray(v) ? "" : itemToStringValue()(v as T);
});
// onInput: setDraft(next)；select/clear/外部 value 生效: setDraft(undefined)
~~~

**置信度**：已确认（代码无回填路径）；补“受控 value 外部变化 → input.value 跟随”用例。

### S2-display-02 data-table 用 effect 回写页码，过滤时先空页再整页重建

**位置**：`src/components/data-table/createRowModel.ts:61-77`。

**现状**：`pageCount` 是 memo，但 pageIndex 越界收敛放在 `createEffect` 的 apply 里写回 `state.setPagination`；`pageRows` 先用旧 pageIndex 计算。

**影响**：实测（`/tmp/probe/p3.ts`，`bun --conditions=browser`）一次过滤变更内 **row 数序列为 `[0, 11]`**：消费方 `<Show fallback="No results">` 先切空态、`<For>` 销毁全部行，下一拍再重建。每次按键一次 O(N) DOM 重建，行内组件状态、焦点、打开的菜单全部丢失。仅在“当前在最后一页且过滤使页数下降”时触发，但过滤 + 分页是 data-table 主用法。

**修复**（读时钳制，删除回写 effect）：

~~~ts
const pageCount = createMemo(() => Math.ceil(filteredRows().length / state.pagination().pageSize));
const pageIndex = createMemo(() =>
  Math.min(state.pagination().pageIndex, Math.max(0, pageCount() - 1)),
);
const pageRows = createMemo(() => {
  const { pageSize } = state.pagination();
  const start = pageIndex() * pageSize;
  return sortedRows().slice(start, start + pageSize);
});
~~~

写入口（nextPage/setPageIndex/setPageSize）继续写合法值；对外 `getPageCount/getCanNextPage` 用 `pageIndex()`。

**置信度**：已确认（实测中间值 0，final pageIndex 0 / rows 11）。

### S2-display-01 ImagePreload 在服务端不产出 preload link

**位置**：`src/components/image/ImagePreload.tsx:35-37,85-103`；`Image.tsx:75-77`。

**现状**：`getImagePreloadHead()` 在无 `document` 时返回 undefined，组件直接 `return null`；插入 `<link>` 的 `createEffect` 只在客户端运行。服务端 HTML 中永远没有 `<link rel="preload" as="image">`。

**依据**：`@solidjs/web` 自带 `useHead(tag | tag[] | (() => tag[]))`（client/server 两个产物同签名），支持 getter props 与 `key` 去重；SSR 时写入 head。

**影响**：`priority`/`preload` 的核心收益是首屏 LCP，而 SSR/SSG 页面里它在 HTTP 首屏就丢失；客户端水合后才注入，已经太晚。这是公开 API 在 SSR 下静默失效。

**修复**：

~~~tsx
import { useHead } from "@solidjs/web";

const ImagePreload: Component<ImagePreloadProps> = (props) => {
  useHead(() => ({
    tag: "link",
    key: () => linkKey(props.imgAttributes),
    props: {
      rel: "preload", as: "image",
      ...(props.imgAttributes.srcSet
        ? { imagesrcset: props.imgAttributes.srcSet, imagesizes: props.imgAttributes.sizes }
        : { href: props.imgAttributes.src }),
      crossorigin: props.imgAttributes.crossorigin,
      referrerpolicy: props.imgAttributes.referrerpolicy,
      fetchpriority: props.imgAttributes.fetchpriority,
    },
  }));
  return null;
};
~~~

同时删除手写 head 管理（约 105 行）与 `img.src = img.src` 的 hydration hack，改用 `isHydrating()`。

**置信度**：已确认（`useHead` 在安装版 client/server 类型中存在；服务端分支只有 `return null`）。

### S2-nav-01 Tabs 高亮是 effect 回写的派生状态，且用全局 activeElement 判定

**位置**：`src/components/tabs/Tabs/Tabs.context.tsx:97-108`；相关 `TabsTrigger.tsx:87-94`、`useTabsKeyboard.ts:14-22`。

**现状**：

~~~ts
createEffect(() => value(), (current) => {
  if (current === undefined) return;
  const active = document.activeElement as HTMLElement | null;
  if (active?.getAttribute("role") !== "tab") setHighlightedValue(current);
});
~~~

`highlightedValue` 是本地状态，但几乎只由这条 effect 从 `value()` 回写，属于典型的派生状态晚一个 flush。

**影响**：同一 flush 内读 `highlightedValue()` 的 `tabindex`/`data-highlighted` 先看到旧值；更严重的是判定用**全局** `document.activeElement.role`：只要页面上任何 tablist 的 tab 持有焦点，本 tablist 的受控 `value` 变化就不再同步高亮（双 Tabs、路由/父组件程序化改 value 时必现）。高亮与 `aria-selected` 指向不同 tab，roving tabindex 停在旧项。

**修复**：把“用户导航过的高亮”建模为本地覆盖，其余直接派生：

~~~ts
const [navigated, setNavigated] = createSignal<TabsValue | null>(null);
const highlightedValue = createMemo(() => navigated() ?? value());
createEffect(() => value(), (v) => setNavigated((prev) => (prev === v ? prev : null)));
~~~

或直接用可写派生 `createSignal<TabsValue | undefined>((prev) => value())` 并在 focus/键盘导航时写。

**置信度**：已确认（effect 回写 + 全局 activeElement 均源码可证）；补双 tablist 单测。

### S2-nav-02 Resizable 拖拽帧内的同步测量

**位置**：`src/components/resizable/useResizablePanelGroup.ts:111-123`；`ResizableHandle/resizable.handle-drag.ts:94-108`。

**现状**：每次 pointermove 都调用 `ctx.groupSizePx()`（读 `clientWidth`/`clientHeight`，强制布局）与 `dragSign()` → `isRtl()`（`getComputedStyle`，强制样式重算）；而上一帧 rAF 刚通过 `setStore` 改过 `flex-grow`，布局必然已脏。60Hz 拖拽 1 秒 = 60 次强制 layout + 60 次 getComputedStyle。

**修复**：把不变量在 pointerdown 时取一次，会话状态用普通变量（无需 signal）：

~~~ts
// onPointerDown
drag = {
  pointerId, handle,
  startCoordinate: axisCoordinate(event),
  startPrevSize: adjacent.prevSize,
  groupSizePx: ctx.groupSizePx() || 1,
  sign: ctx.orientation() === "horizontal" && ctx.isRtl() ? -1 : 1,
};
// onPointerMove
drag.pending = drag.startPrevSize +
  ((axisCoordinate(event) - drag.startCoordinate) * drag.sign / drag.groupSizePx) * 100;
~~~

窗口在拖拽中 resize 的极端情况，在 pointerup commit 时重算即可。

**置信度**：已确认代码每帧调用；掉帧幅度建议用 Performance 面板数 Layout/Recalculate Style 次数验证。

### S2-SYS-01 233 处 memo-omit：把 OmitView 物化，抵消 spread 快路径

**位置**：全仓 233 处，代表 `src/components/alert/Alert/Alert.tsx:7`、`avatar/AvatarImage/AvatarImage.tsx:16`、`button-group/ButtonGroup/ButtonGroup.tsx:7`。

**现状**：

~~~tsx
const others = createMemo(() => ({ ...omit(props, "variant", "class") }));
// ...
<div {...others()} />
~~~

**为什么是兼容层**：`@solidjs/web` 的 `spread` 对 `OmitView` 有专门快路径（`web.js:692` 起：`view instanceof OmitView` → `collectProps(..., SOURCE_OMIT, skip)`，逐键 `sourceGet`、按需跟踪）；把 omit 结果 spread 进普通对象会物化成 `SOURCE_PLAIN`，快路径失效。正确写法在仓库里已经存在：`Button`、`InputGroupButton`、`Spinner` 直接把 omit 视图交给 spread。

**影响**：每个组件实例多一个 memo；memo 的 compute 读全部 rest props（宽依赖），任一 rest prop 变化都要整包重建对象，再让 spread effect 做一次全量 collect+diff——同一份快照做两遍。`WIDE_SCOPE_DEPS`/`GRAPH_GROWTH` 方向的成本，且让“只关心某几个 prop”的优化无从谈起。

**修复**：

~~~tsx
const others = omit(props, "variant", "class");
<div {...others} />
~~~

只有确实需要多次读取同一批 rest props、且需要稳定对象身份时才保留 memo。

**置信度**：已确认（runtime 源码 + dist 编译产物 + 仓库内正例三重验证）。

### S2-SYS-02 SSR 与 Solid 2 守卫的虚假安全感

**位置**：`.github/scripts/check-ssr.mjs`、`.github/scripts/check-solid-apis.mjs`。

**现状**：SSR 脚本只 import 63 个服务端入口 + `renderToString` 渲染 7 个关闭态组件；Solid 2 守卫是 7 条逐行正则（`splitProps`/`mergeProps`/`onMount`/`<Dynamic>`/`classList=`/`createTrackedEffect`/旧导入）。

**后果**：本轮 P0（document 崩溃）、P1（Switch/Combobox 受控、Toast 泄漏、ImagePreload SSR 失效、memo-omit、effect 回写）**全部不在门禁覆盖内**；`check:ci` 全绿给了错误信心。

**修复**：见 §9 批次 5 与 §10。要点：(a) SSR 全组件渲染 + hydration 矩阵；(b) AST 守卫（单函数 effect、compute 写、组件体 document、memo-omit、ref 内原语、context 包装、untrack 消音）；(c) 测试开启 Solid diagnostics 并对 code fail；(d) attribution 性能冒烟。

**置信度**：已确认（脚本内容 + 实测漏报）。
### S2-overlay-02 DialogSurface 手写缓存 children，条件/函数 children 永久冻结

**位置**：`src/components/dialog/DialogSurface/DialogSurface.tsx:16-25,121`；`SheetContent.tsx:29-34`、`DialogContent.tsx:21-26` 通过函数 children 注入真实内容。

**现状**：

~~~tsx
let cachedChildren: JSX.Element | undefined;
const renderChildren = () => {
  if (cachedChildren === undefined) {
    cachedChildren = typeof props.children === "function" ? props.children() : props.children;
  }
  return cachedChildren;
};
~~~

只在第一次求值，此后没有任何重置/失效分支。`<DialogContent>{tab() === "a" ? <FormA/> : <FormB/>}</DialogContent>`、`{items().map(...)}` 永远停在首帧；关闭后旧子树仍被闭包持有。这是“Solid 1 一次性 children”语义的兼容写法，在 Solid 2 里既无必要也不正确。

**修复**：删除缓存，直接 `{props.children}`（Solid 的 `insert()` 会随 children 变化重跑）；确需延迟创建时用 `createMemo(() => (typeof props.children === "function" ? props.children() : props.children))`。补“切换两段结构后 DOM 跟着变”的用例（现有集成测试只渲染静态 children）。

**置信度**：已确认（无失效分支；代码路径闭合）。

### S2-DT-02 DatePicker 的 showOutsideDays 被显式 undefined 击穿

**位置**：`src/components/date-picker/DatePicker/DatePicker.tsx:121`、`Calendar.tsx:36-44,169`。

**现状**：DatePicker 原样透传 `showOutsideDays={props.showOutsideDays}`（未传即 `undefined`）；Calendar 把默认值 `showOutsideDays: true` 放在 `merge` 默认层，而 Solid 2 的 `merge` 让显式 `undefined` 覆盖默认值。实测：`<Calendar>` 为 0 个 `.invisible`，`<Calendar showOutsideDays={undefined}>` 与打开 DatePicker 均为 12 个——DatePicker 默认隐藏非本月日期，与 shadcn/DayPicker 语义相反。

**修复**：`showOutsideDays={props.showOutsideDays ?? true}`；系统性修法是把默认值移出 `merge`，统一 `const showOutsideDays = () => merged.showOutsideDays ?? true`（同文件 `mode`/`numberOfMonths` 已是正例），并 grep 所有 `={props.x}` 包装层透传。

**置信度**：已确认（探针 12 vs 0 个 `.invisible`）。

### S2-DT-03 Calendar 无网格键盘语义与 roving focus

**位置**：`src/components/calendar/Calendar/CalendarMonth.tsx:129-157,83-106`、`CalendarDay.tsx:63-105`。

**现状**：没有 `role=grid/row/gridcell`、没有 `onKeyDown`、没有 `tabindex`/roving；每格是裸 `<button>`，文本只有 “26”，`aria-label=null`。实测 `<Calendar defaultMonth={2024-06}>` 内 **44 个可 Tab 的 button**（42 天 + 2 导航）；对某天派发 ArrowRight 不 `preventDefault`、焦点不动、页面滚动。这是与 shadcn（DayPicker）差距最大的一条功能语义缺失。

**修复**：先修 S2-DT-04 拿到稳定 cell 身份，再做 `role=grid` + 单 roving cellular focus + APG 键盘矩阵（方向键日/周、PageUp/PageDown 月、Home/End 周首尾、Enter/Space 选择、Shift+方向键跨月）；可复用 `~/utils/roving-navigation` 的 RTL/键位表，但二维网格需另写 ±7 与 Page 映射。

**置信度**：已确认（探针 44 tabbable / aria-label=null / ArrowRight 无效）；APG 行为来自 DayPicker 官方文档。

### S2-POS-01 Positioner 的 autoUpdate 订阅生命周期被配置依赖反复重建

**位置**：`packages/positioner/src/create-positioner.ts:134-161`；消费侧 `src/components/select/SelectContent/useSelectContent.ts:52-82`、`src/components/popover/PopoverContent/usePopoverContent.ts:37-42`。

**现状**：effect 的 compute 返回 `{ refEl, floatEl, placement, strategy, middleware }` 依赖包，apply 只解构 `refEl/floatEl`，但 placement/strategy/middleware 任一变化都会让 apply 重跑并**先 cleanup 再重挂** autoUpdate。消费侧的 middleware 是访问器工厂（如 `createSelectMiddleware({ useItemAlign: useItemAlign() })`），工厂体读 `ctx.value()`/`ctx.items`，因此 Select 每次选中值、每次选项注册都会移除/重加所有 scroll 监听、disconnect/重建 ResizeObserver、重跑 `getOverflowAncestors`。

**影响**：点击瞬间 O(祖先深度) 强制样式计算 + 监听器抖动；RO 重建会丢掉首帧观察语义。属性能病态（P1），不是崩溃。

**修复**：拆两个 effect——订阅只跟 `[reference(), floating()]`；重算跟 `[placement, strategy, middleware]` 走 `update()`。验证：改 placement 后 `window.addEventListener` 调用次数应为 0。

### S2-POS-02 每次 update 无缓存遍历祖先链 getComputedStyle

**位置**：`packages/positioner/src/middleware/containing-block-offset.ts:53-55,90-96`、`middleware/hide.ts:49-53`、`utils/dom.ts:48,100-112`、`auto-update.ts:44-48,68-74`。

**现状**：默认管线以 `hide() + containingBlockOffset()` 收尾；两者都会沿祖先链逐层 `getComputedStyle`。autoUpdate 把 scroll/resize/visualViewport 事件**直接**接到 update，无 rAF/节流。每个 scroll tick 触发一次 computePosition，包含 8–15 次 `getBoundingClientRect` 与 O(祖先深度) 次强制样式计算；`getViewportBoundary` 还被 flip/shift/size/hide 各调一次。

**修复**：把祖先/裁剪矩形/包含块变成可缓存测量，仅元素或布局变化时失效；scroll 合并到一帧再 update；middleware 输入改注入 `clippingRect`/`ancestorRect`，保持纯函数。验证：spy `getComputedStyle`，断言第二次 update 为 0。

### S2-POS-03 middlewareData 每次 update 都是新对象，消费者被迫绕 EFFECT_RELAY_TEAR

**位置**：`packages/positioner/src/create-positioner.ts:130`；`select/SelectContent/useSelectContent.ts:101-113`；`popover/PopoverContent/usePopoverContent.ts:45-47`；`tooltip/TooltipContent/useTooltipContent.ts:75-77`；`hover-card/HoverCardContent/useHoverCardContent.ts:47-49`。

**现状**：`setMiddlewareData(result.middlewareData)` 每轮都是新对象（`compute-position.ts:64` 每轮 spread），信号默认 `===` 必通知。Select 已用 boolean memo 绕开，注释自证；其余三组件直接读，scroll/resize 每 tick 让所有读者重算。

**修复**：不要暴露可变数据袋，暴露细粒度派生访问器（`referenceHidden`/`escaped`/`availableWidth`）；或给 `middlewareData` 信号传结构 `equals`。这同时消除 Select 的 workaround。

### S2-INFRA-02 全仓零 hydration 测试

**位置**：`tests/` 全局；`@solidjs/testing-library` 类型 `dist/index.d.ts:38`（`options.hydrate`）。

**现状**：`grep -rn "hydrate\|renderToString" tests` 只有 1 个命中，且是测试标题字符串；`renderToString` 在 `tests/` 出现 0 次。testing-library 1.0-rc.2 的 `render(ui, { hydrate: true })` 完全未使用。

**影响**：SSR 首帧属性、Portal/浮层、`data-*` 状态、ref 时序、条件渲染在 hydration 下的差异无任何回归防线；纯 jsdom 客户端测试永远看不到 mismatch。

**修复**：新增 `tests/ssr/hydration.test.tsx`：`renderToString` → 容器 `innerHTML` → `render(..., { hydrate: true, container })`，断言节点复用、无 mismatch、事件接管。建议先覆盖 12 个代表组件（Button/Input/Tabs/Accordion/Dialog/Drawer/Select/Popover/Tooltip/Calendar/DataTable/Toast）。

### S2-INFRA-03 PR CI 的 paths 过滤漏掉构建/文档/dev 配置

**位置**：`.github/workflows/pr-check.yml:8-23,181-184`。

**现状**：`paths` 只含 `src/**`、`packages/positioner/**`、`vite.config.ts`、`vitest.config.ts`、`vitest.setup.ts`、`TESTING.md`、`.github/scripts/**` 等；漏掉 `vite.config.ssr.ts`、`vite.config.dev.ts`、`vite.shared.ts`、`dev/**`、`docs/**`、根 README/AGENTS/SOLID2_MIGRATION。

**影响**：只改这些文件的 PR 不触发任何 job，`needs: [check, tests, build]` 不存在，auto-merge 可在零检查下合入 main——直接破坏“合并前必须通过 check/test:coverage/check:branches”的规则。

**修复**：补齐 paths 或改 `paths-ignore`；auto-merge 加显式 success 断言（check/tests/build 三项）。

### S2-INFRA-04 check-branches 的归因豁免会漏掉跨行分支，positioner 无精确门禁

**位置**：`.github/scripts/check-branches.mjs:162,192-203,220`。

**现状**：`BRANCH_CONSTRUCT` 只匹配 branch **起始行**是否含 `if/?/&&/||/??/switch/case/catch`；跨行三元或 `??` 的起始行不含构造符，会被当作 JSX 归因产物放行。脚本还 `if (!relPath.startsWith("src/")) continue`，positioner 不在精确门禁内，且 `packages/positioner/vitest.config.ts` 无 coverage 块。

**影响**：`check:branches` 声称“真实源码构造零遗漏”，但对最常见的跨行三元存在系统性假阴性；定位引擎完全没有精确覆盖率门禁。

**修复**：用 AST 判断 branch span 是否对应真实条件节点，而不是匹配起始行；脚本参数化 root/coverage 覆盖 positioner；positioner 单独阈值 + 诊断守卫。

---

## 5. P2：系统性模式与组件级中优先级问题

> 说明：P2 不逐条展开完整代码（各组报告有 file:line 与骨架），这里按“同一根因”聚合，给出位置、后果与统一修法。P2 数量较多，修复时应按模式批量处理，而不是逐条打补丁。

### 5.1 派生状态回写 / 生命周期模拟（Solid 1 心智残留）

| ID | 位置 | 问题 | Solid 2 修法 |
| :--- | :--- | :--- | :--- |
| S2-MENU-07 | `combobox/Combobox/Combobox.tsx:182-196` | `autoHighlight` 用 effect 回写 `internalActiveIndex`；每个 item 的 active memo 依赖整个 `filteredItems()` 数组 | 把“用户高亮”与“派生高亮”分开：`active = createMemo(() => override() ?? firstEnabled(filtered()))`，删除 effect |
| S2-FORM-02 | `radio-group/RadioGroupItem/RadioGroupItem.tsx:114-120,34-52` | 每个 item 在 effect 里做全组 `querySelectorAll` 算 roving tabindex：选值一次 O(n²) 查询 + DOM 写；首帧/SSR 无 tabindex | group 级 `tabStop` memo，item 只做 `tabindex={ctx.tabStop() === props.value ? 0 : -1}`（ToggleGroup 已是此写法） |
| S2-FORM-04 | `checkbox/Checkbox.tsx:38`、`switch/Switch.tsx:32`、`number-input`、`slider`、`radio-group`、`toggle-group` | 受控种子值统一用 `createSignal(untrack(() => props.defaultX))`；RadioGroup/ToggleGroup 甚至直接读 props（dev 会触 STRICT_READ_UNTRACKED） | 统一 `createSignal(() => props.defaultX)`（可写派生 signal）；这是官方推荐的 seed 形态，且不需要 untrack 消音 |
| S2-FB-06 | `questionnaire/QuestionnaireChoice/useQuestionnaireChoice.ts:62-69` | `defaultChecked` 用两个 effect 分别写 `selections` / `defaults`，同一 accessor 订阅两次；长问卷 = 2N 个 relay | 改“注册 accessor”，由 `answers.ts` 的 memo 直接派生（同文件受控路径已这么做）；删除两个 effect |
| S2-FB-07 | `questionnaire/questionnaire.registry.ts:24-51` | 可变数组 + version signal 手工模拟同步写；`items()` 返回同一数组引用，下游 memo 会被 `===` 相等门吞掉 | draft-first `createStore`（`setState(s => s.items.push(x))`），或至少让 `items()` 返回新数组；先验证 Solid 2 同 tick 连续 draft 写可见性 |
| S2-nav-05 | `carousel/Carousel/useCarousel.ts:44-57` | 手写 `count` 影子计数器，注释前提“函数式 setter 不含前一次写入”经实测为假（三次 `setN(c=>c+1)` flush 后为 3）；`visibleCount` 在 CarouselItem 重复实现且语义漂移 | 删除 `count`，用 `setItemCount(n => n + 1)`；`visibleCount` 收敛到 context 单一 memo |
| S2-nav-06 | `resizable/resizable.lifecycle.ts:75-80`、`useResizablePanelGroup.ts:38-40` | `queueMicrotask` 模拟“子面板全部挂载后初始化”；`registryVersion` 手工失效边让每个 Handle 读它 | 父级 `onSettled`（实测子先父后）做一次性初始化；注册表变化暴露为 memo 数组，删除版本号 |
| S2-nav-04 | `carousel/CarouselContent/useItemSizeMeasure.ts:11-41` | orientation 只在 `onSettled`/RO 回调里读，运行时切换后按旧轴测量；位移与可见数全错 | 把 `orientation()` 放 effect compute，测量在 apply；RO 重新 observe（或 measure 时读 compute 传入的轴） |
| S2-nav-03 | `scroll-area/ScrollArea/useScrollAreaMetrics.ts:41-57,78` | 每个 scroll 事件写两个新对象信号（默认 `===` 必通知）；纵向滚动也写横向 metrics，双轴 fan-out | `createSignal(..., { equals })` 折叠未变化 metrics；或只存 scrollTop/Left 原始数，metrics 用 memo 派生 |
| S2-MENU-09 | `context-menu/ContextMenuSub/ContextMenuSub.tsx:112` 等 | 子菜单 open 用 effect 回写父浮层，两个 effect 互写；靠 `openedViaParent` 防回环 | 单一状态源（父/子共享 store 或 context），删除互写 effect；用 `createProjection` 派生“哪个子菜单打开” |
| S2-MENU-14 | `dropdown-menu/DropdownMenu/DropdownMenu.tsx:128`、`context-menu/ContextMenu/ContextMenu.tsx:126` | `finalFocus` 从 Content prop 经 effect 回写根状态 | 注册表/直接读取；或把 finalFocus 作为 context 的 accessor，避免状态镜像 |
| S2-MENU-11 | `context-menu` / `dropdown-menu` 多处 | 用 `queueMicrotask` 模拟“挂载后聚焦 + 首项高亮”，微任务无 cleanup；与 flush 的相对顺序无契约 | `onSettled` + effect apply（DOM 已提交）直接聚焦；需要与本次写同帧用 `onFlush` |
| S2-FB-09 | `questionnaire/useQuestionnaireRoot.ts:108-113,157-171` | 导航聚焦/末题提交用 `queueMicrotask` 延迟 | 聚焦直接放 effect apply；末题提交用 `onFlush(requestSubmit)` |
| S2-FB-10 | `QuestionnaireItem.tsx:32-37,52`、`MessageScrollerButton.tsx:57-62` | 用 effect 写 `inert` DOM 属性，且与 JSX `inert` 双写（为 jsdom 兼容） | 删除 effect，保留 `inert={!active()}`；测试断言 `hasAttribute(inert)`，真实浏览器/axe 更贴近 |
| S2-nav-08 | `accordion/AccordionContent/AccordionContent.tsx:106-125` | 用户 `style` 被丢弃；用户 `onAnimationEnd` 会覆盖内部卸载（既有报告残留） | 合并 style；`callEventHandler` 后再执行内部逻辑 |
| S2-MENU-17 | `context-menu/ContextMenu/ContextMenu.tsx:57` | 用 effect 合成“trigger 中心”锚点回退，首帧不渲染/两次渲染 | 在 pointerdown 时直接计算虚拟锚点（事件里已有坐标），删除 effect |

### 5.2 注册表 / 整表广播 / keyed 扇出（性能）

| ID | 位置 | 问题 | Solid 2 修法 |
| :--- | :--- | :--- | :--- |
| S2-MENU-05 | `select/SelectItem/useSelectItem.ts:51-52`、`SelectItem.tsx` | `isSelected/isActive` 直读根信号：200 项下拉每次方向键/选中重跑全部 item；`labelOf` 读整个 store | `createProjection` 选中/高亮映射；item 只读 `selected[id]`/`activeId`，不要读整表 |
| S2-MENU-08 | `context-menu/ContextMenuContent/context-menu.popup-items.ts:39` | 菜单项注册用数组信号，每次注册全量 `compareDocumentPosition` 排序 | 用 DOM 顺序查询（`panel.querySelectorAll([role=menuitem])`）或 `createProjection`；注册只记录元素，排序读时一次 |
| S2-MENU-06 | `combobox/Combobox/Combobox.tsx:155-170` | 禁用项用 `Set` 信号 + 每 item 注册 effect：200 项 = 200 effect + 每次 O(n) Set 拷贝 | store 的 `disabled[id]` 布尔叶子；item 派生读取，无注册 effect；或 `createProjection` |
| S2-FORM-07 | `toggle-group/ToggleGroup/ToggleGroup.context.ts:123-132` | 每个 item 在 `onSettled` 写全局数组 signal；所有 item 的 tabindex 依赖全表，读取端每次全表 find/some | group 级 memo：`enabled/firstEnabled/usable/values`；item O(1) 比较；`toArray` 结果 memo 化 |
| S2-nav-14 | `tabs/Tabs/Tabs.context.tsx:110-121` | trigger 注册表是全量数组信号；每次挂载/卸载复制数组并广播所有 trigger | 用 DOM 顺序（`tablist.querySelectorAll([role=tab])`）或 store/projection；roving 读 DOM 顺序 |
| S2-display-05 | `data-table/createTableRows.ts:27-31`、`createTableSelection.ts` | `rowSelection` 是单个 record signal；每行 `getIsSelected` 读整表。实测单击 1 行触发 20/20 行选择 effect | `createStore` 按 id 存布尔 + item 读 `rowSelection[id]`；或 `createProjection(fn, seed, { key: id })`（官方用例正是“Selection without notifying every row”） |
| S2-display-04 | `data-table/createTableHeaders.ts` | Header/Group/Header 每次调用全新建对象：列显隐一次 = 全部表头 DOM 重建、排序按钮焦点丢失 | 用 memo 缓存 header groups，或把 header 对象身份与列定义绑定；`For keyed` 稳定身份 |
| S2-FB-08 | `message-scroller/anchoring.ts:407-411`、`scroll-state.ts:124-132`、`visibility.ts:105-111` | scroll 热路径同步 3 趟 O(n) 布局读（contentBottom 全量 rect + capturePrependAnchor + computeVisibility）；`visibleMessageIds` 每帧新数组 | contentBottom 用最后一行 O(1)；scroll 只排 rAF；`visibleMessageIds` 加 `equals` 数组比较；`scheduleState` 已有却未用于 scroll |
| S2-MENU-13 | `select/SelectContent/SelectContent.tsx` “选中项对齐” | 定位热路径读 `getComputedStyle`/`offset*` 并写 `scrollTop` | 在打开时测量一次并缓存；对齐用 positioner 的 `itemAlign` middleware 数据，不在每帧读样式 |
| S2-MENU-12 | `combobox/ComboboxContent/useComboboxContent.ts` | 宽度用同步 `getBoundingClientRect`，而 positioner 已有 `matchWidth` middleware | 用 `matchWidth` 的 middlewareData，删除手写测量 |

### 5.3 浮层 / 菜单 / 焦点行为

| ID | 位置 | 问题 | 修法 |
| :--- | :--- | :--- | :--- |
| S2-MENU-02 | `SelectContent.tsx:142-165`；`ContextMenu.tsx:185`；`DropdownMenu.tsx:167`；`useComboboxContent.ts:46` | 外部点击关闭 4 份独立实现；Select 仍在捕获阶段 `stopPropagation`，吞掉全页 pointerdown（AUDIT_REPORT 只修了 Popover） | 抽 `useOutsidePress`：capture 监听只关闭、不 stopPropagation；嵌套浮层用层栈/`data-slot` 识别 |
| S2-MENU-03 | `SelectContent.tsx:113-165` 等 | 键盘导航 3 套实现；Select 缺 Home/End/PageUp/PageDown/typeahead | 抽 `createListKeyboard`（方向/Home/End/typeahead/loop/RTL），Combobox/Select/Menu 共用 |
| S2-MENU-04 | `select/SelectContent/SelectContent.tsx:63-94,188-220` | 为保住 item 注册表常驻挂载 Portal：关闭态仍定位/监听，重开首帧沿用旧坐标；`deferItems` + signal + effect + setTimeout 三件套补丁 | 注册表迁到 `createStore`/projection 后，用 `<Show>` 真正挂载；关闭不保留 DOM；删除 deferItems 三件套 |
| S2-MENU-10 | `DropdownMenu.tsx:82-128`、`ContextMenu.tsx:126-185` | 关闭后焦点归还：手工边沿检测 + `closedInternally` 双通道，ContextMenu 与 DropdownMenu 逐字复制 | 抽 `createMenuFocusReturn`；用 `onFlush` 写关闭状态，焦点归还放 effect apply |
| S2-overlay-03 | `popover/PopoverContent/PopoverContent.tsx:26-95`；`DialogSurface.tsx:96-127` | PopoverContent 的 props 面没有原生属性（`role=dialog` 永远无名、无 `aria-label`/`onKeyDown`），且 `{...rest()}` 排在内部 `onKeyDown` 之后 → 用户传入即顶掉 modal Tab 陷阱；DialogSurface 的 `onAnimationEnd` 同理被覆盖，退场被 300ms 截断 | rest 先展开；内部 `onKeyDown` 用 `callEventHandler` 组合；公开 `aria-label`/`aria-labelledby`；`onAnimationEnd` 组合而非覆盖 |
| S2-overlay-04 | `hover-card/HoverCardContent/useHoverCardContent.ts:66-108` | 通用 `usePresence` 已存在，HoverCard 仍是第 4 份手写 Presence，且缺 `skipWhenNoAnimation`/`suppress`，行为与 Tooltip/Popover 漂移 | 统一到 `usePresence`；把“是否跳过退场/是否立即卸载”变成参数 |
| S2-overlay-05 | `src/utils/ref.ts:10-25` 使用点 | `createRefEffect` 的 cleanup 在元素卸载时不会执行（Solid 2 ref 无 teardown 返回值），浮层关闭后 `floating()` 指向 detached 节点；TooltipGroup 的 0 矩形特判是它的补丁 | 用两段式指令工厂：setup 返回 `(el) => cleanup`，或把清理放组件体 `onSettled`；不要用 signal 让 effect 猜“元素没了” |
| S2-overlay-08 | `popover/Popover`、`tooltip/Tooltip`、`hover-card/HoverCard` | `onOpenChange` 仍是裸 boolean，缺 `ChangeEventDetails`；Dialog/Drawer 已有 | 统一 details 工厂（`createChangeEventDetails`），三组件补齐；这也为 `cancel()` 语义铺路 |
| S2-overlay-09 | `tooltip/Tooltip`、`hover-card/HoverCard` | “延迟开关机”约 55 行 ×2 整段复制，默认值来源不一致 | 抽 `createHoverIntent`（open/close delay、source、disabled），两个组件共用 |
| S2-nav-07 | `sidebar/SidebarMenuButton` | 用 `hidden` 隐藏 TooltipContent 代替 `Tooltip disabled`，复制整段 JSX | 直接传 `disabled`，删除复制 |
| S2-nav-09 | `pagination/PaginationLink/PaginationLink.tsx:7` | 用非响应式 `omit` 快照透传 props，组件 spread 不会更新 | 直接把 omit 视图交给 spread（同 §S2-SYS-01） |
| S2-nav-10 | `sidebar/SidebarProvider/useIsMobile.ts:15`、`SidebarProvider.tsx` | 移动端判定在组件体求值，SSR 与首帧 hydration 分叉 | 用 CSS 媒体查询 + `matchMedia` effect；首帧用 SSR 安全默认（或 `clientOnly`） |
| S2-nav-17 | `collapsible/CollapsibleContent` | 无高度动画、无 `data-state`，与 shadcn 语义差距 | 复用 accordion 的 height 测量/动画机制；补 data-state/data-open |
| S2-FORM-03 | `radio-group/RadioGroupItem/RadioGroupItem.tsx:62-112` | 内部选中绑元素级原生 `click`（target 阶段先于 Solid 委托），用户 `onClick` 的 `preventDefault` 无法取消；`stopPropagation` 又会让选中完全不发生 | 删除原生监听，JSX 中 `callEventHandler(props.onClick, e)` 后再执行内部 select；omit 列表加 onClick/onKeyDown |
| S2-FORM-08 | `field/Field*` | Field 家族零 ARIA 关联：description/error 无 id，Field 不提供 `aria-describedby`/`aria-invalid` 聚合 | Field context 生成 id，子部件注册；control 自动拼 describedby/invalid（Base UI Field 语义） |
| S2-FORM-10 | `checkbox/Checkbox.tsx` | rest props 没 omit `onCheckedChange`，被 spread 当 DOM 事件 `checkedchange` 绑到 span | omit 列表补 `onCheckedChange`；用 `callEventHandler` 组合 |
| S2-FORM-13 | `checkbox/Checkbox.tsx` | 默认把 `name` 回退成自动 id：未命名 checkbox 也污染 FormData | 只有显式 `name` 才提交；与 RadioGroup 的 name 策略统一 |

### 5.4 SSR / hydration / 媒体

| ID | 位置 | 问题 | 修法 |
| :--- | :--- | :--- | :--- |
| S2-display-03 | `ImagePreload.tsx:91-100`、`Image.tsx:54-59,76` | effect 以“每次新建的 imgAttributes 对象”为依赖：加载态一翻转就拆/建 link | 用 `useHead` 的 getter/key；或把稳定字段 memo 化，只依赖真正变化的 src/srcSet |
| S2-display-09 | `ImageElement` | 无条件执行 `img.src = img.src`（React hydration 兼容残留） | 用 `isHydrating()` 判断；或完全删除，交给浏览器 |
| S2-display-12 | `Image.tsx` / `Image.utils.ts` | dev 校验、LCP 登记、自定义 loader 放在 `createMemo` 的 compute 里（副作用） | 移到 `onSettled` 或 effect apply；memo 只做纯派生 |
| S2-overlay-15 | `alert-dialog` / `dialog` / `drawer` / `sheet` / `hover-card` | `EXIT_FALLBACK_MS` 在 4 处重复定义；Presence 4 份实现（usePresence、HoverCard、Toast、Dialog） | 抽 `usePresence` 单一实现；常量集中；动画结束用 `animationend`/`transitionend` + 兜底，不硬编码 200/300ms |
| S2-DT-01 | `date-picker/DatePicker`、`time-picker/TimePickerContent` | DatePicker/TimePicker 无条件渲染 PopoverContent，SSR 崩溃（P0 同源） | 修 `useFocusTrap` 后自然修复；SSR 矩阵补这两个组件 |
| S2-SYS-03 | `check-ssr.mjs` | 只渲染 7 个关闭态组件，Drawer/DatePicker 崩溃漏检；无 hydration 测试 | 全组件矩阵 + open 态 + hydrate 冒烟（详见 §10） |

### 5.5 兼容层 / API 面收敛

| ID | 位置 | 问题 | 建议 |
| :--- | :--- | :--- | :--- |
| S2-SYS-04 | 30 个 `createContext<T | null>(null)` + 22 个 `useXxxContext` 包装 | Solid 2 无默认 context 的 `useContext` 直接返回 T 并抛 `ContextNotFoundError`；包装只为收窄类型与中文报错 | 改 `createContext<T>()`；如保留中文报错，用**一个**泛型 `createRequiredContext(name)` 工厂，删除 22 份重复；同时消除 `T | null` 传播 |
| S2-SYS-05 | `src/utils/ref.ts`：34 处 `createRefEffect`、14 处 `mergeRefs`、12 处 `forwardRef` | 为“ref 回调无 owner”写的 signal+effect 中转；官方推荐两段式 ref 指令工厂，普通监听甚至无需 cleanup（元素移除自动回收） | 优先用指令工厂；保留 `forwardRef` 仅用于转发用户 ref；`mergeRefs` 与原生 `ref={[a,b]}` 能力重叠，评估删除 |
| S2-SYS-06 | `createChangeEventDetails` + `allowPropagation` | `allowPropagation()`/`isPropagationAllowed` 是 13 处 no-op API（事件已派发，无法回退）；属“完整移植 Base UI API”而非功能对齐 | 从公开类型移除或标 deprecated；保留真正有行为的 `cancel()`（35 处使用）与 `reason/event/trigger` |
| S2-SYS-07 | 11 个 `onOpenChange` + 12 个 `onValueChange` + 15 个 checked/pressed 回调 | 事件处理器里先调用户回调、再写内部状态；用户回调若启动 async，关闭/选中写入会被 hold，UI 停留旧态 | 写状态用 `onFlush(() => setInternal(next))`；`details.cancel()` 仍在前同步判断。Solid 2 文档的 Menu 示例正是此场景 |
| S2-SYS-08 | 2 处 `children(() => untrack(() => props.children))` | 冻结 children 首次解析；动态 slot 不更新 | 直接把 `{props.children}` 交给 Provider；只在确需一次解析时用 `children(() => props.children)` |
| S2-overlay-02 | `DialogSurface.tsx:16-25` | 手写 `cachedChildren` 缓存 children 首次求值；Dialog/Sheet 通过函数 children 注入真实内容，整条链路被冻结（P1，详见 §4 补充） | 删除缓存，直接 `{props.children}`；确需延迟用 `createMemo` |
| S2-MENU-15 | `Select` | 初始值快照未用 untrack，与同组 Combobox/ContextMenu/DropdownMenu 不一致 | 统一用 `createSignal(() => props.defaultValue)` 或统一 untrack；以约定为准 |
| S2-MENU-16 | 多处注释 | 用 Solid 1 同步刷新语义解释顺序约束（如“setter 会立即更新”） | 更新注释，改为 Solid 2 staged writes/onFlush 语义；避免误导后续维护 |
| S2-display-13 / S2-DT-02 | 8 个组件 9 处 + DatePicker `showOutsideDays` | `merge({ ...defaults }, props)` 被显式 `undefined` 击穿（Solid 2 中 `undefined` 是真实值）；DatePicker 默认隐藏非本月日期（P1） | 内部包装组件不要透传未定义 prop；默认值改用 accessor `??` 归一（Calendar 的 mode/numberOfMonths 已是正例） |
| S2-FB-03/04 | `toast/state/store.ts:74-96`、`useToastLifecycle.ts:5-7,127-139` | 同 id 重新发 toast 不清 `delete`，退场中无法复活；退场移除硬编码 200ms，与动画时长/reduced-motion 解耦 | 更新分支重置 `delete: false` 并加复活路径；退场用 `animationend`/`transitionend` + 兜底，常量与样式同源 |
| S2-FB-11 | `MessageScrollerButton.tsx:64-74`、`Toggle.tsx` | 手写 bound-handler 分发，只认数组形态，漏对象形态；与 `callEventHandler` 重复 | 统一用 `callEventHandler` |

### 5.6 日期 / 时间组件（datetime 组专项）

| ID | 位置 | 问题 | 修法 |
| :--- | :--- | :--- | :--- |
| S2-DT-02 | `DatePicker.tsx:121`、`Calendar.tsx:36-44,169` | `showOutsideDays` 显式 undefined 击穿默认 true；实测 Calendar 0 个 `.invisible`，DatePicker 12 个 | DatePicker 归一 `?? true`；Calendar 默认值改 accessor（与 mode/numberOfMonths 一致） |
| S2-DT-03 | `CalendarMonth.tsx:129-157`、`CalendarDay.tsx:63-105` | 无 role=grid/row/gridcell、无 roving、无键盘矩阵；44 个 Tab 停靠点；日按钮 aria-label=null | 网格 roving focus + APG 键盘矩阵（方向/Page/Home/End/Enter/Space）；先做 S2-DT-04 拿稳定 cell 身份 |
| S2-DT-04 | `CalendarMonth.tsx:83-106` | 翻月重建全部 42 格（For keyed 身份 + 新 Date 数组），注释声称的 Index 槽位复用已随 Index 移除失效 | 用稳定 key（ISO 日期）或 `<Repeat>`/固定 42 槽 + accessor；测量/roving 都依赖它 |
| S2-DT-05 | `Calendar.tsx` 多月视图 | 每月一对导航、同 aria-label 同动作；`canNext` 只按首月算，出现整月越界的死月 | 导航只保留一组，作用于整体视图；canNext 按最后一个月判断 |
| S2-DT-06 | `TimePickerColumn/useTimePickerColumn.ts:115` | 每次按键构造 Intl 对象（12h 每键 2 个 DateTimeFormat） | 按 locale/hourCycle memo 化 formatter |
| S2-DT-07 | `DatePicker.tsx:118` | 展示月份由 `defaultMonth={value()}` 驱动，只在重新挂载时生效；伪受控 | 用受控 `month` + 内部 state 派生；或明确 defaultMonth 语义 |
| S2-DT-08 | `TimePickerContent` | 列滚动定位用 `scrollIntoView`，无门控/测量，可能连带滚动页面 | 用容器 `scrollTop` 计算并限制在列内；rAF 门控 |
| S2-DT-09 | `Calendar` | `disabled` 只支持 boolean/函数，缺 rdp `Matcher | Matcher[]` | 实现 matcher 归一（日期/区间/星期/函数），内部统一成函数 |

### 5.7 结构 / 维护性（P2）

| ID | 位置 | 问题 | 建议 |
| :--- | :--- | :--- | :--- |
| S2-SYS-09 | 测试层 | 454/459 文件 import `flush`，10,105 次调用；大量测试在断言“当前实现的中间态/时序” | 在 `tests/utils` 提供 `renderWithFlush`/`fireEventAndFlush` 统一入口；测试只断言用户可观察结果；需要中间态的地方显式注释原因 |
| S2-SYS-10 | `src/utils/logger.ts` | 184 行日志库，全仓仅 9 处使用；`logger.hot` 的节流/惰性求值对组件库收益低 | 降到 30 行以内的 dev-only `warn` 封装，或移到 dev 工具；不要作为公开 API 形状的一部分 |
| S2-SYS-11 | `image/Image.utils.ts`（625 行）、`image/lib/dev-checks.ts`（392 行） | Image 一个组件占 2,036 行，dev 校验/loader/LCP 混在一起；SRP 风险 | 拆分 `image/dev/`、`image/loader/`；生产路径不 import dev-checks |
| S2-SYS-12 | 组件目录 | 31/60 有 DESIGN.md，20/60 有 docs；dialog/select/popover/tooltip 等复杂组件 DESIGN 缺失 | 复杂组件补 DESIGN；文档随实现更新（AGENTS 已有要求） |
| S2-SYS-13 | 测试 | button/skeleton/textarea 无专属测试目录；dialog 仅 1 个测试文件（集成在别处） | 补最小行为用例；至少覆盖受控/非受控与键盘 |
| S2-SYS-14 | 全仓 | 34 条 `biome-ignore`、1 处 `@ts-ignore`、1 处 `as any`；部分 ignore 理由已过期 | 逐条复核；优先消除类型逃逸，保留有明确理由的 a11y ignore |
### 5.8 Positioner（自研定位引擎）

> 说明：positioner 整体质量高于组件层，Solid 2 问题较少；以下为根层审查结论，若 positioner 子组报告有补充，以本报告为准。

| ID | 位置 | 问题 | 建议 |
| :--- | :--- | :--- | :--- |
| S2-POS-01 | P1 | `create-positioner.ts:134-161`；`select/.../useSelectContent.ts:52-82` | effect 的依赖包包含 placement/strategy/middleware；任一变化都 cleanup 后**全量重挂 autoUpdate**（scroll 监听 + ResizeObserver + 祖先遍历）。Select 的 middleware 访问器读 `ctx.value()`/`items`，每次选中/注册都触发 | 拆两个 effect：订阅只跟 `[reference, floating]`；重算跟配置。改配置不得重挂监听 |
| S2-POS-02 | P1 | `containing-block-offset.ts:53-55,90-96`；`hide.ts:49-53`；`utils/dom.ts:48,100-112`；`auto-update.ts:44-48,68-74` | 每次 update 沿祖先链无缓存 `getComputedStyle`，scroll/resize 又直连 update；滚动帧 O(祖先深度) 强制样式计算 + 8–15 次 gBCR | 缓存祖先/裁剪矩形/包含块，rAF 合并 update；middleware 保持纯函数，测量上移 |
| S2-POS-03 | P1 | `create-positioner.ts:130`；`useSelectContent.ts:101-113`；Popover/Tooltip/HoverCard | `middlewareData` 每次 update 新对象，信号 `===` 必通知；Select 已加 boolean memo 绕 EFFECT_RELAY_TEAR，其余三组件直读 | 暴露细粒度派生访问器（`referenceHidden`/`escaped`）；或给信号传结构 `equals` |
| S2-POS-04 | P2 | `create-positioner.ts:100-102,129` | `strategy` 是 options 的纯透传副本，又作为信号写回，属无谓状态镜像 | 改 `createMemo(() => unwrap(options.strategy))`，删 `setStrategy` 与返回信号 |
| S2-POS-05 | P2 | `create-positioner.ts:106-161` | `update()` 与 effect apply 双路径重复 null 分支；公开 `update` 的写入是 microtask 批次，在组件体/其他 compute 调用会触 REACTIVE_WRITE_IN_OWNED_SCOPE，文档未写 | 收敛为单一 `computeAndSet(state)`；文档写明 update 只能从事件/effect apply 调用、必要时 flush |
| S2-POS-06 | P2 | `middleware/flip.ts:90-166` | flip 只翻一次、只看主轴、boundary 只用视口；`fallbackPlacements` 实际只可能用第一个；测试 `flip.test.ts:387-398` 把“不翻”固化为预期 | 明确能力边界或补 crossAxis/alignment fallback；测试改成行为契约 |
| S2-POS-07 | P2 | `middleware/arrow.ts:45-58`；`TooltipArrow.tsx:21-30`；`useComboboxContent.ts:37` | arrow 中间件热路径现测 DOM，但 `data.arrow` 全仓无消费者；组件改在 JSX 现读 trigger 宽度，resize 后偏移/宽度 stale | 接线 `data.arrow`；或删除中间件并把测量放稳定 effect |
| S2-POS-08 | P2 | `auto-update.ts` 全文 | 浏览器硬依赖：无 SSR 守卫、window resize/visualViewport 不可关、`instanceof Element` 跨 realm 误判、祖先遍历不进 ShadowRoot/不处理 fixed 祖先 | 加 `isServer`/能力守卫；选项化 window resize；跨 realm 用 `nodeType`；文档写边界 |
| S2-POS-09 | P2 | `packages/positioner/vitest.config.ts`、tests | positioner 独立 vitest setup 未接 Solid 诊断守卫（根有），恰是 effect/untrack 最密集的包，EFFECT_RELAY_TEAR 类回归 CI 抓不到 | 复用 `tests/utils/diagnostics` 或等价 setup；开 attribution 冒烟 |
| S2-POS-10 | P3 | `packages/positioner/tests` | 测试固化实现细节：`window.addEventListener` spy、RO observed 顺序、reset 上限 9 次、`await Promise.resolve()` 代 flush、transform 字符串正则 | 改行为断言（坐标/placement/监听器数量归零）；时序用 `flush()` 明确 |
| S2-POS-11 | P3 | `create-positioner.ts:163-169` | `floatingStyles` memo 无收益且取整只在样式层 | 直接返回 style 对象，或把取整放进 x/y 派生 |
| S2-POS-12 | P3 | `middleware/size.ts:46-48` | `size.apply` 在计算中途产生副作用，reset 时重复执行；apply 改尺寸后后续 middleware 仍用旧 rects | 把 apply 延到一轮结束；或声明 size 后必须重算 |
| S2-POS-13 | P3 | `docs/positioner.md` | 文档与实现漂移：size 顺序、arrow、containingBlockOffset、update 语义、autoUpdate 重挂 | 按实现校准文档，并写“与 floating-ui 的差异” |
| S2-POS-14 | P3 | `core/compute-position.ts:67-78` | reset 从头重跑全部 middleware；超上限后仍记录 reset 的 data 但不改 placement | 超过上限时清掉 reset data 或明确降级语义 |
| S2-POS-15 | P3 | `virtual-element.ts` | 坐标为可变闭包，API 语义不明确（何时 update、谁负责通知） | 文档写明；或提供 `setCoords` + `refresh()` |

### 5.9 工程 / 测试 / 构建 / 文档

| ID | 级别 | 位置 | 问题 | 建议 |
| :--- | :---: | :--- | :--- | :--- |
| S2-INFRA-01 | P0（已并入 §3） | `.github/scripts/check-ssr.mjs:14,141` | 只渲染 7 个关闭态组件；Drawer 即使关闭、DatePicker、打开态 Popover/Dialog 在 renderToString 下崩溃而检查全绿 | 全组件 SSR 矩阵 + open 态 + hydrate（见 §10.1） |
| S2-INFRA-02 | P1 | `tests/`；testing-library types:38 | 全仓 0 个真实 hydration 测试；唯一 hydrate 命中是测试标题字符串；未使用 render(ui, { hydrate: true }) | 新增 tests/ssr/hydration.test.tsx：renderToString → innerHTML → hydrate，断言节点复用/无 mismatch/事件接管 |
| S2-INFRA-03 | P1 | `.github/workflows/pr-check.yml:8-23,181-184` | PR paths 漏 vite.config.ssr.ts/.dev.ts/vite.shared.ts、dev/**、docs/**、根 README/AGENTS/SOLID2；这类 PR 不触发任何 job，auto-merge 的 needs 语义失效 | 补齐 paths 或改 paths-ignore；auto-merge 加显式 success 断言 |
| S2-INFRA-04 | P1 | `.github/scripts/check-branches.mjs:162,192-203,220` | 归因产物豁免按 branch 起始行是否含分支构造符判定：跨行三元/?? 起始行不含构造符 → 被当归因产物放行；只扫 src/，positioner 无精确门禁且 vitest 无 coverage 块 | AST 判断 branch span；脚本参数化 root/coverage，覆盖 positioner |
| S2-INFRA-05 | P2 | `tests/` | flush() 仪式化：10,104 次 / 5,266 用例（1.92/例），3,844 次紧跟 expect；纯函数测试也在断言间 flush；TESTING.md 0 次提 flush | tests/utils 统一 flush 入口；纯函数/同步行为不 flush；TESTING.md 增规范 |
| S2-INFRA-06 | P2 | `tests/` import | testing-library 1.0-rc.2 无统一 flush 导出（仅 render/renderHook/renderRef/testEffect/cleanup），457 文件各自 import flush | 统一 helper，禁止裸 import（存量迁移） |
| S2-INFRA-07 | P2 | `tests/` 多处 | 固化实现微任务时序：flushInit(){await Promise.resolve()×2}、resizable 断言微任务前中间态、dev 冒烟写死两 tick | 改行为断言；实现去 queueMicrotask 后测试仍应通过 |
| S2-INFRA-08 | P2 | `.github/scripts/check-solid-apis.mjs` | 仅 7 条逐行正则；漏单函数 createEffect、compute 写、untrack 消音、memo-omit（131 处/130 文件）、手写 context throw、ref cleanup、SSR document、onFlush；不扫 dev/tests | 用 typescript/ts-morph 重写为 AST 规则（见 §10.2） |
| S2-INFRA-09 | P2（疑似） | `package.json` exports | development 条件先于 node，缺 browser/worker/deno；某些 SSR/dev 解析可能落到客户端产物 | 用条件矩阵实测；调整顺序/补齐并加 check:build 断言 |
| S2-INFRA-10 | P2 | `.github/scripts/check-docs.mjs` | 不识别 ./hooks/*、./utils/* 通配导出（合法写法误报）；只校验 import 名，不校验用法/示例可运行 | 支持 exports 模式；示例做 tsc/运行冒烟 |
| S2-INFRA-11 | P2 | `tests/` 镜像 | 镜像率 73.9%；button/skeleton/textarea 无专属测试目录；dialog 13 个子组件只有 1 个 integration 文件 | 补最小行为契约测试 |
| S2-INFRA-12 | P2 | `packages/positioner/vitest.config.ts` | positioner 不在 check-branches 范围，vitest 无覆盖率门槛；零遗漏只对 src/ 成立 | 复用根门禁；positioner 单独阈值 + 诊断守卫 |
| S2-INFRA-13 | P3 | `docs/architecture.md:132` | 仍教 Solid 1 写法：ref 回调里 addEventListener + onCleanup 解绑，与 AGENTS/Solid 2 ref 语义冲突 | 改两段式 ref 指令工厂或组件体 onSettled（§2 规则 8） |
| S2-INFRA-14 | P3 | `SOLID2_MIGRATION.md:5,50` | 自相矛盾（进行中 vs 已完成）、计数过期、未登记自造兼容层（memo-omit/context/ref shim/onFlush 未用） | 校准状态与计数；增加兼容层待清理章节 |
| S2-INFRA-15 | P3 | `.github/scripts`、`biome.json` | check:ci 的 Biome 路径不含 .github/scripts 与配置/dev，但注释声称统一 Biome | 扩大 lint 范围或修正注释 |
| S2-INFRA-16 | P3 | `vitest.config.ts:56` | 阈值注释 93.46% vs 实际 98.42%，已过期 | 删具体数字或每次更新 |
| S2-INFRA-17 | P3 | `check-ssr.mjs` / `check-build-output.mjs` | 失败计数分母错误；import 入口绕过 exports 条件，未真正验证包入口解析 | 按 cases 总数计分母；通过包名/条件 import 验证 exports |
| S2-INFRA-18 | P3 | `dev/` | playground 不在任何 CI 门禁（类型/构建/lint 都不跑） | 加 vite build ./dev + dev tsc + 静态/交互冒烟 |
---

## 6. P3：低风险质量项（按组汇总）

| ID | 位置 | 问题 | 处理 |
| :--- | :--- | :--- | :--- |
| S2-FORM-09 | `slider/Slider/Slider.tsx` | 自动布局用 `Array.from({ length })` 造下标数组（Index 移除后的 workaround） | 用 `Repeat` 或固定 thumb 列表 |
| S2-FORM-11 | `toggle/Toggle.tsx` | 手写 bound-handler 数组分支，与 `callEventHandler` 重复且漏对象形态 | 统一 `callEventHandler` |
| S2-FORM-12 | `number-input` / `slider` | 注释漂移（blur effect 已不存在）、`disabled() === undefined` 永假分支 | 删注释/死分支 |
| S2-MENU-15 | `select/Select/Select.tsx` | 初始值快照未 untrack，与同组三组件不一致 | 统一 seed 写法 |
| S2-MENU-16 | 多处注释 | 用 Solid 1 同步刷新语义解释顺序约束 | 改为 staged writes/onFlush 表述 |
| S2-MENU-17 | `context-menu/ContextMenu/ContextMenu.tsx:57` | effect 合成 trigger 中心锚点，首帧不渲染/两次渲染 | pointerdown 时直接算虚拟锚点 |
| S2-MENU-18 | `select/SelectContent` | rest 展开在 id 之后，用户 id 覆盖 listbox id、打断 aria-controls | rest 提前 / omit id |
| S2-MENU-19 | `select/SelectItem` | item tabindex 与 aria-activedescendant 模型矛盾 | 删除 item tabindex |
| S2-MENU-20 | `context-menu/ContextMenuTrigger` | 常驻 pointermove 监听仅为长按容差 | 按需挂载/解绑 |
| S2-nav-11 | `scroll-area/ScrollBar` | `aria-hidden` 是恒不成立的死三元 | 删除死分支 |
| S2-nav-12 | `collapsible/Collapsible` | `keepMounted` 泄漏成 DOM 属性 | omit 内部 prop |
| S2-nav-13 | `tabs/TabsContent` | id 注册是挂载快照，与 Trigger 的响应式注册不一致 | 统一注册表/onSettled |
| S2-nav-15 | `sidebar/SidebarMenuSkeleton` | 随机宽度在渲染期生成（每次渲染变化） | 用稳定 id/seed |
| S2-nav-16 | `scroll-area` / `resizable` | 拖拽只监听 pointerup，pointercancel/lostpointercapture 时状态残留 | 补 cancel/lostcapture 收尾 |
| S2-nav-18 | `accordion` 键盘 | 依赖 `document.activeElement` + 全局属性选择器 | 用 item 注册表/最近祖先 |
| S2-overlay-10 | 4 处手写 previous 值跟踪 | Solid 2 effect apply 第二参已提供 prev | 用 `(value, prev)` |
| S2-overlay-11 | 浮层 | `data-state` 与 `data-open/data-closed` 两套状态属性并存 | 统一一套，文档写清 |
| S2-overlay-12 | `popover/Popover` | `isVisible` 计算出来没人用（死代码 + 误导） | 删除或接线 |
| S2-overlay-13 | `tooltip/TooltipContent`、`hover-card` | rest 位置导致用户 id 顶掉内部 contentId / 被静默丢弃 | rest 先展开，内部 id 后写 |
| S2-overlay-14 | `tooltip/TooltipArrow` | 渲染期同步 `getBoundingClientRect`（强制布局、不随 resize 更新） | 放 effect/onSettled，或 CSS 计算 |
| S2-overlay-15 | `alert-dialog` | 缺 DESIGN.md；`EXIT_FALLBACK_MS` 4 处重复 | 统一 usePresence + 常量 |
| S2-FB-09 | `questionnaire/useQuestionnaireRoot` | `queueMicrotask` 延迟聚焦/提交 | onSettled / onFlush（P2 已列） |
| S2-FB-10 | `questionnaire` / `message-scroller` | effect 写 inert 且与 JSX 双写 | 删除 effect（P2 已列） |
| S2-FB-11 | `message-scroller/MessageScrollerButton`、`toggle` | 手写 bound-handler 分发 | `callEventHandler` |
| S2-FB-12 | `message-scroller.visibility.ts:114-141` | IO `rootMargin` 只在创建时计算，运行中改 scrollMargin/peek 后与测量线不一致 | observer 参数进 effect 依赖或重建 |
| S2-DT-10 | `Calendar` / `DatePicker` / `TimePicker` | `rest()`/omit 全量枚举清单：新增 prop 静默泄漏；`id`/`aria-*`/`autoFocus` 无类型 | 用 `ComponentProps<"div">` 派生 + 显式 omit |
| S2-DT-11 | `CalendarDay` | 单格 8 个 tracked getter、每格每次 `new Date()` | 单 memo 位标记，today 提升为 prop |
| S2-DT-12 | `calendar` / `date-picker` | 注释/文档与实现漂移（声称有键盘逻辑，实际没有）；死样式选择器 | 文档与实现同步 |
| S2-DT-13 | `time-picker/TimePickerColumn` | ref→signal→createRefEffect→addEventListener 兼容层 | JSX 事件 / ref 指令工厂 |
| S2-DT-14 | `TimePicker` | 类型面大于实现：`clear`/`input` reason 与 `Option.disabled` 永不产生 | 删/实现 |
| S2-DT-15 | `TimePicker` | `baseDate` 是创建期快照，长期挂载/SSR 下日期陈旧 | 用 today 派生 |
| S2-DT-16 | `DatePicker` | 硬编码 `"Pick a date"`、格式化不走 Intl 缓存 | labels 表 + formatter memo |
| S2-DT-17 | tests/docs | 门禁全绿但覆盖不到本文 P0/P1；一条 AUDIT 断言已过期 | 补 SSR/键盘/默认值用例 |
| S2-display-12 | `image/Image.utils.ts` | dev 校验 / LCP 登记 / loader 放在 memo compute | 移到 onSettled/effect apply |
| S2-display-13 | 8 个组件 9 处 | `merge` 默认值被显式 undefined 击穿 | 默认值改 accessor `??` 归一 |
| S2-SYS-15 | 全仓注释/文档 | 多处“Solid 2 已修复”与实际不符（如 SSR 已补齐、presence 已统一、菜单共享核心已抽但根层仍复制） | 按本报告校准 docs 与 DESIGN |
| S2-INFRA-13 | `docs/architecture.md:132` | 仍教 Solid 1 的 ref 回调 + onCleanup 事件绑定 | 改两段式 ref 指令工厂/onSettled |
| S2-INFRA-14 | `SOLID2_MIGRATION.md:5,50` | 状态自相矛盾、计数过期、未登记自造兼容层 | 校准状态并加“兼容层待清理” |
| S2-INFRA-15 | `.github/scripts`、`biome.json` | Biome 路径不含 scripts/配置/dev，注释却称统一 | 扩大范围或修正注释 |
| S2-INFRA-16 | `vitest.config.ts:56` | 阈值注释 93.46% vs 实际 98.42% | 删数字或更新 |
| S2-INFRA-17 | `check-ssr.mjs` / `check-build-output.mjs` | 失败分母错误；import 绕过 exports 条件 | 修分母；用包名/条件 import 验证 |
| S2-INFRA-18 | `dev/` | playground 无 CI 门禁 | 加 dev tsc/build/冒烟 |

---

## 7. 组件矩阵（60 个）

> 评分 = Solid 2 原生度（5 最好，1 最差），由各组审查员按“响应式模型 / 兼容层 / 性能 / 维护性”综合给出。评分 ≤ 2.5 的组件应优先进入重构批次。

| 组件 | 评分 | 关键 Solid 2 问题（级别） | 关键机会 / 兼容层 |
| :--- | :---: | :--- | :--- |
| accordion | 4 | 退场标记 effect 复位；用户 style/onAnimationEnd 覆盖（P2/P3） | 抽 height 测量 effect；键盘用 closest |
| alert | 4 | 4 个部件同款 memo-omit | 直接 spread omit 视图 |
| alert-dialog | 3 | 继承 Dialog：SSR 崩、children 冻结、merge 默认值；无 DESIGN | 随 Dialog 修复；复用 usePresence |
| aspect-ratio | 4 | style 合并顺序与注释矛盾 | `--ratio` 变量 + spread 顺序统一 |
| attachment | 3 | Trigger 的 `component`/`type` 只在挂载时读一次（P2） | `dynamic(() => props.component)` |
| avatar | 3 | 两个信号镜像同一 img 状态；首帧重影 | 单 derived 状态机 |
| badge | 4 | 无 | 直接 spread omit |
| breadcrumb | 5 | 无 | — |
| bubble | 4 | 无 | 直接 spread omit |
| button | 4 | children 回调里 log.warn（compute 副作用） | warn 移到 onSettled；已是 omit 直接 spread 的正例 |
| button-group | 4 | 2 处 memo-omit | 删 memo |
| calendar | 2 | 无网格键盘/roving（P1）；翻月重建 42 格；多月导航错（P2） | `Repeat`/稳定 key；role=grid + APG 键盘 |
| card | 4 | merge 默认值（P2） | 默认值 accessor 化 |
| carousel | 3 | orientation 切换测量不更新（P2）；手写 count 基于错误前提 | 删影子计数；测量进 effect compute |
| checkbox | 3.5 | onCheckedChange 泄漏到 DOM；name 回退自动 id（P3） | `createSignal(fn)` seed；omit 补齐 |
| collapsible | 3.5 | 无高度动画/data-state；keepMounted 泄漏（P2/P3） | 复用 accordion 动画机制 |
| combobox | 3 | 受控 value→input 不同步（P1）；Set 信号 + 每 item effect；autoHighlight effect 回写 | 派生 inputValue；keyed projection；matchWidth |
| context-menu | 3 | item 注册全量排序；子菜单 effect 互写；queueMicrotask 聚焦（P2） | projection/reconcile；共享 listbox 运行时 |
| data-table | 2 | 页码 effect 回写（P1）；选择扇出/表头身份（P2）；无受控 state 切片 | `createProjection`/store、memo header、读时钳制 |
| date-picker | 2 | SSR 崩（P0）；showOutsideDays 默认击穿（P1）；month 伪受控 | 修 useFocusTrap；默认值归一；受控 month |
| dialog | 2 | SSR 崩（P0）；children 冻结（P1）；onAnimationEnd 被覆盖（P2） | usePresence；删除 cachedChildren；rest 顺序 |
| drawer | 2 | SSR 崩（P0）；Presence 自建 + 裸 300；手写 previous | usePresence；document 读取移入 effect |
| dropdown-menu | 3 | 根层与 ContextMenu 逐字复制（焦点/外部点击/键盘）；finalFocus effect | 抽 createMenuRoot/createMenuFocusReturn |
| empty | 4 | EmptyMedia class 与 data-variant 双源 | 单源派生 |
| field | 2.5 | 零 ARIA 关联（P2）；9 个纯样式壳 | Field context + describedby/invalid 聚合 |
| hover-card | 2 | 第 4 份手写 Presence（P2）；延迟机复制；onOpenChange 无 details | 换 usePresence；抽 hover intent |
| image | 2 | SSR 无 preload（P1）；effect 依赖新对象；`img.src=img.src`；memo 里副作用（P2） | `useHead`；`isHydrating`；compute/apply 拆分 |
| input | 3.5 | defaultValue effect 可简化；memo-omit | 直接 JSX defaultValue；删 memo |
| input-group | 3 | Addon 通过 querySelector 聚焦（既有）；6 处 memo-omit | ref/context；删 memo |
| item | 4 | merge 默认值（P2） | 默认值 accessor 化 |
| kbd | 5 | 无 | — |
| label | 3 | 依赖全局 `[aria-labelledby]` 查询转发，CSS.escape 拼选择器 | 统一可访问名关联策略 |
| marker | 4 | 无 | 直接 spread omit |
| message | 4.5 | 无响应式错误 | 删 memo-omit |
| message-scroller | 3 | scroll 热路径 3×O(n)（P2）；每帧新数组；IO rootMargin 不更新（P3） | O(1) contentBottom；rAF 调度；signal equals |
| number-input | 3 | untrack seed；注释漂移；name 提交显示文本 | `createSignal(fn)`；hidden input canonical value |
| pagination | 4 | PaginationLink 非响应式 omit 快照（P2） | 直接 spread omit 视图 |
| popover | 3 | props 面无原生属性/onKeyDown 被 rest 覆盖（P2）；isVisible 死代码；onOpenChange 无 details | rest 顺序；补 details；删死代码 |
| progress | 3 | data-progressing 布尔、无 indeterminate/complete（P2） | presence data-* + 单派生 |
| questionnaire | 2.5 | 受控 cancel 后 DOM 不同步；defaultChecked 双 effect；registry 手工版本号（P2） | 注册 accessor；draft-first store；删 queueMicrotask |
| radio-group | 2 | 每 item effect + 全组查询（P2）；onClick 无法取消（P2）；seed 无 untrack | group tabStop memo；JSX 事件组合 |
| resizable | 3.5 | 拖拽每帧 getComputedStyle/clientWidth（P1）；queueMicrotask + version（P2） | pointerdown 缓存不变量；onSettled 初始化 |
| scroll-area | 3 | metrics 新对象双轴 fan-out；死三元；拖拽缺 cancel（P2/P3） | equals / 原始数 + memo |
| scroll-arrows | 5 | 无 | — |
| select | 2 | 常驻挂载 + deferItems 三件套；O(n) 扇出；键盘缺 Home/End/typeahead | projection；Show 挂载；共享 listbox 键盘 |
| separator | 5 | 无 | — |
| sheet | 3 | 继承 Dialog：SSR/children/merge；`side` 默认值被击穿 | 随 Dialog 修复 |
| sidebar | 3.5 | tooltip 用 hidden 代替 disabled；isMobile SSR/hydration；随机宽度（P2/P3） | disabled 接线；CSS 媒体查询 |
| skeleton | 5 | 无 | memo-omit 完全可删 |
| slider | 3 | Array.from 下标数组；死分支；values 每次分配（P3） | `Repeat`；values memo |
| spinner | 5 | 无（唯一直接 omit 视图的正例） | 作为全仓模板 |
| switch | 2 | 受控 hidden input 无 change 接线（P1）；无 aria-labelledby；seed untrack | 与 Checkbox 共享“可见 span + hidden input”原语 |
| table | 4 | 7 个部件同款 memo-omit | 直接 spread omit |
| tabs | 3.5 | 高亮 effect 回写 + 全局 activeElement（P1）；注册表全量数组；content id 快照 | writable derived/memo；DOM 顺序 roving |
| textarea | 4 | 无受控语义（纯透传）；memo-omit | 与 Input 统一受控策略；删 memo |
| time-picker | 3 | SSR 崩（P0）；每键构造 Intl；scrollIntoView 无门控（P2） | 修 hook；formatter memo；scrollTop 测量 |
| toast | 2.5 | 滑动监听无 teardown（P1）；单 paused 布尔（P1）；同 id 复活/200ms（P2） | pause 源集合；onSettled 清理；animationend + 兜底 |
| toggle | 3.5 | 手写 bound-handler（P3） | callEventHandler |
| toggle-group | 3 | item 注册表 O(n²)（P2）；seed 无 untrack；values 每次分配 | group memo；`createSignal(fn)` |
| tooltip | 3 | floating() 僵尸节点；id 被 rest 覆盖；arrow 同步测量；延迟机复制（P2/P3） | ref 指令工厂；rest 顺序；抽 hover intent |

### 7.1 优先重构顺序（评分 ≤ 2.5）

`data-table`、`date-picker`、`dialog`、`drawer`、`hover-card`、`image`、`radio-group`、`select`、`switch`、`calendar`、`field`、`questionnaire`、`toast`。其中 `dialog/drawer/hover-card/image/date-picker/calendar` 的根因高度重叠（Presence、ref、SSR、默认值），适合按“浮层生命周期”“SSR/head”“默认值与受控”三条线合并修复。

另：`packages/positioner` 整体评分 **3.5/5**（不在 60 组件矩阵内）。P1 为订阅生命周期重建、每次 update 的祖先样式遍历、middlewareData 对象身份；详见 §5.8 与新增的 §4 P1。

---

## 8. 与 shadcn / Base UI 的功能对齐（复刻功能而非 API）

### 8.1 覆盖度

本仓库导出 62 个入口 / 60 个组件目录，覆盖 shadcn/ui 绝大多数结构型组件，并额外提供 AI/聊天类组件（attachment、bubble、message、message-scroller、questionnaire、marker）。与 shadcn 官方清单相比，目前**缺少的高价值组件**是：

| 缺失组件 | 重要性 | 说明 |
| :--- | :---: | :--- |
| Command | 高 | Cmd+K 命令面板，shadcn 常用；本仓库无对应实现，Combobox 不能直接替代 |
| Menubar | 中高 | 桌面应用菜单栏；ContextMenu/DropdownMenu 的键盘/焦点逻辑可复用 |
| NavigationMenu | 中 | 站点主导航（hover 展开、viewport 动画） |
| Chart | 中 | 图表容器与 tooltip/legend 语义；不属于 Base UI 核心，但 shadcn 有 |
| InputOTP | 中 | 一次性验证码输入；当前无 |
| Typography | 低 | 纯 class 约定 |
| Sonner | 低 | 本仓库 Toast 已是独立实现，功能覆盖即可，不需要同名 API |
| NativeSelect | 中 | 原生 select 的样式封装；当前只有自定义 Select |
| CheckboxGroup / Fieldset | 中 | shadcn/Base UI 新表单组合；Field 家族已有部分结构，但无多选组语义 |
| Autocomplete / OTPField | 中 | Base UI 新组件；与 Combobox/Input 有复用空间 |
| Meter / Toolbar | 低 | Base UI 组件；Meter 可与 Progress 共享语义 |
| Direction | 低 | Base UI 的 RTL provider；本仓库靠 `dir` prop 分散实现 |

> 交叉核对：doctrine 组实际拉取了 shadcn registry 61 个 UI 文件与 Base UI `llms.txt` 36 个组件，产出 60 行“上游 → 本仓库 → 缺口候选”矩阵；上表是其中与本仓库结构差距最大的候选，具体 props/键盘/ARIA 仍需按上游组件页逐项核实。

### 8.2 已有组件的功能语义缺口（不看 API 名字，看用户能否完成同样的事）

| 组件 | 缺口 | 影响 | 建议 |
| :--- | :--- | :--- | :--- |
| Field | 无 label/description/error 的 id 与 aria 聚合 | 读屏无法关联错误/描述；Base UI Field 的核心价值 | 补 Field context + `aria-describedby`/`aria-invalid` |
| Calendar | 无网格键盘 / roving / APG 矩阵；非本月日期默认隐藏（DatePicker） | 键盘/读屏不可用；与 DayPicker 行为不一致 | 先稳定 cell 身份，再实现 APG 键盘 |
| Collapsible | 无高度动画 / data-state | 与 shadcn 视觉/动画语义不一致 | 复用 accordion 机制 |
| Progress | 无 indeterminate / data-complete；`data-progressing` 是布尔值 | 无法表达不确定进度；样式选择器失效 | 补 data-* presence 语义 |
| Select | 键盘缺 Home/End/Page/typeahead；item 常驻挂载 | 长列表可用性/性能 | 共享 listbox 键盘 + projection |
| Combobox | 受控 value 与 input 不同步；chips 模式键盘（既有报告） | 受控用法显示错误 | 派生 inputValue；补 chips 键盘 |
| DataTable | 无受控 state 切片；columns 非响应式；行选择扇出 | 与 TanStack/shadcn 用法差距；大表性能差 | 受控 slices + projection + memo header |
| DatePicker | month 伪受控；disabled 缺 Matcher；默认隐藏非本月 | 受控/校验场景不完整 | 受控 month + Matcher 归一 |
| TimePicker | 类型面大于实现（clear/input reason、Option.disabled）；locale 文案硬编码 | API 承诺与实际不符 | 删除未实现 API 或补齐 |
| Toast | 同 id 复活/暂停源/退场时长 | 常见“更新同一条提示”用法失效 | 修状态机；与 Sonner 行为对齐 |
| Image | SSR preload 失效；next/image 移植层过重 | LCP 收益丢失；维护成本 | `useHead` + 拆 dev/loader |

### 8.3 API 面收敛：不要“完整移植 Base UI”

用户要求“复刻功能而非完整移植 API”。当前代码里有一批**只为 API 形状存在、没有行为**的兼容面，应当删掉或标 deprecated：

| 项 | 现状 | 建议 |
| :--- | :--- | :--- |
| `allowPropagation()` / `isPropagationAllowed` | 13 处，明确注释为 no-op（事件已派发，无法回退） | 从公开类型移除；或改名 `x` 并标 deprecated |
| `ChangeEventDetails.trigger/event` | Dialog/Drawer 有；Popover/Tooltip/HoverCard 仍是裸 boolean | 先统一 details，再谈裁剪；不要半套 |
| `SelectContent.placement` | 已标 deprecated，保留兼容参数 | 下个大版本删除 |
| Select 的 `mounted` 兼容字段 | 注释自述“仅保类型” | 删除 |
| `createChangeEventDetails` 的 `allowPropagation` 记录语义 | 无消费方 | 随上项删除 |
| 过宽的 props 透传（`rest()` 全量枚举） | 新增 prop 静默泄漏；id/aria 覆盖内部 | 改 `ComponentProps` 派生 + 显式 omit 清单/内部 props 常量 |

### 8.4 应当摒弃的上游/历史低质量模式

| 模式 | 现状 | Solid 2 替代 |
| :--- | :--- | :--- |
| Presence 依赖 `animationend` + 300/200ms 硬编码 | Dialog/Drawer/HoverCard/Toast 各一份 | 单一 `usePresence`；`getAnimations()`/`animationend` + 与样式同源的兜底；`prefers-reduced-motion` |
| 外部点击在 document 捕获阶段 `stopPropagation` | Select 仍保留 | 只 close 不 stop；嵌套层用层栈/`data-slot` 识别 |
| 手写 hover intent 计时器 | Tooltip/HoverCard 两份 55 行 | 抽 `createHoverIntent`；`onFlush` 处理打开写 |
| ref 回调 cleanup 用 signal+effect 猜卸载 | `createRefEffect` 34 处 | 两段式 ref 指令工厂；普通监听无需 cleanup |
| 手写 roving/registry + 每 item effect | Select/Combobox/Radio/Toggle/Tabs | group 级 memo + DOM 顺序；`createProjection`/store |
| 用 `queueMicrotask` 模拟挂载后初始化 | Resizable、Questionnaire、菜单焦点 | 父级 `onSettled`（子先父后）；`onFlush` 用于同帧写 |
| 受控状态用 effect 回写 | Tabs/Combobox/data-table/Questionnaire | 派生 signal/memo；读时钳制；`createSignal(fn)` |
### 8.5 上游清单核对（doctrine 组）

- **shadcn/ui**：registry 61 个 UI 文件；本仓库覆盖绝大多数结构型组件，并额外提供 attachment/bubble/message/message-scroller 等新 AI 组件。缺口候选：chart、command、input-otp、menubar、native-select、navigation-menu、sonner（Toast 已有独立实现）、checkbox-group、fieldset、autocomplete、otp-field、meter、toolbar、direction。
- **Base UI**：`llms.txt` 36 个组件；本仓库对齐了其受控/非受控、`data-*`、`ChangeEventDetails` 的主要语义，但 Field、Calendar、Select、Combobox、Collapsible、Progress 的功能语义仍有缺口（见 §8.2）。
- **判断口径**：按“用户能否完成同样的事”评估，而不是 props 一一对应；因此本报告不建议为 `allowPropagation` 这类无行为 API 继续加代码。
---

## 9. 修复路线图（按依赖、收益、风险排序）

> 原则：一个小批次只做一件事；每个批次独立 PR、独立门禁；先补失败用例，再改实现，再跑全量。估算以当前仓库规模（60 组件、1,214 文件、459 测试）为基准。

### 批次 0：P0 SSR（0.5–1 天，最高优先）

| 项 | 内容 |
| :--- | :--- |
| 修改 | `useFocusTrap.ts` 的 `previousFocus` 延迟到 effect；`Drawer.tsx:71` 改为可选变量；补 `typeof document`/`isServer` 守卫（若需要） |
| 测试 | SSR 渲染矩阵（60 根组件 × 关闭态；有意义的打开态）；`renderToString` → `hydrate` 冒烟（testing-library `render(..., { hydrate: true })`）；断言无 document 崩溃 / hydration mismatch |
| 门禁 | `check-ssr.mjs` 加入 Drawer/DatePicker/TimePicker/PopoverContent/DialogSurface(open)/SheetContent(open) |
| 验收 | `bun run check:ci`、`bun run build`、`node .github/scripts/check-ssr.mjs`、新增 matrix 脚本全绿；手动 SSR 页面含 Drawer/DatePicker 正常 |
| 风险 | 低；只改初始化时机，不改公开 API |

### 批次 1：P1 用户可感知的行为缺陷（3–5 天）

| 项 | 修改 | 回归用例 |
| :--- | :--- | :--- |
| Switch 受控 | hidden input 补 `onChange` + DOM 回写；可见 span 补 `aria-labelledby` | label 点击、`form.reset()`、FormData、autofill |
| Combobox 受控 | `inputValue` 改为 draft 覆盖 + value 派生 | 外部改 `value` 后 input 文本跟随；clear；多选 |
| Toast 生命周期 | swipe 监听 `onSettled` 清理；pause 改源集合 + delay memo | 卸载中拖拽、hover+focusout、hover+visibilitychange |
| data-table 页码 | 删除回写 effect，读时钳制 pageIndex | 末页过滤：断言一次变更内行数不出现 0、无整页重建 |
| Dialog children | 删除 `cachedChildren`，直接渲染 | 条件 children/列表 children 更新 |
| DatePicker 默认值 | `showOutsideDays ?? true`；默认值 accessor 归一 | DatePicker 默认显示非本月日期与 shadcn 一致 |
| Calendar 键盘 | 先稳定 cell 身份，再实现 role=grid + roving + APG 键盘 | 44→1 tabbable；方向/Page/Home/End/Enter；aria-label 含日期上下文 |

验收：`bun run test:coverage`、`check:branches`、`bun run build`、dev 手测；每个修复必须有“先失败后通过”的用例。

### 批次 2：系统性性能（1–2 周）

1. **memo-omit codemod（233 处）**：`createMemo(() => ({ ...omit(props, ...) }))` → `const rest = omit(props, ...)`；`{...rest()}` → `{...rest}`。先在一个组件试点，确认测试/类型/SSR 全绿后批量；用脚本 + 人工复核（禁止正则盲切，遵循 AGENTS）。收益：每实例少一个 memo + 一次全量对象分配，恢复 OmitView 快路径。
2. **data-table**：`createProjection`/store 行选择、memo 化表头、读时钳制页码；补 1000 行基准（选择一次只重跑 1 行、过滤一次不重建整页）。
3. **Select/Combobox 注册表**：item 元数据迁到 store/projection；删除每 item effect；用 `<Show>` 挂载 content，删 `deferItems` 三件套；共享 listbox 键盘。
4. **MessageScroller / ScrollArea**：contentBottom O(1)、scroll 只排 rAF、`equals` 折叠未变化 metrics。
5. **Resizable**：pointerdown 缓存 groupSize/RTL，删除热路径 `getComputedStyle`。
6. **Positioner**：拆“订阅/重算”两个 effect；缓存祖先/裁剪矩形 + rAF 合并 update；`middlewareData` 改细粒度派生或结构 equals；Select middleware 不再因选中值重挂 autoUpdate。

验收：性能探针（每帧 layout 次数、每键重跑 item 数、选择扇出数）写入测试或 `/tmp` 基准；`WIDE_SCOPE_DEPS`/`HUGE_FAN_OUT` 诊断在 dev 下不再出现。

### 批次 3：生命周期 / ref / Context 原生化（1–2 周）

- 30 个 `createContext<T | null>` 改 `createContext<T>()`；保留一个泛型 `createRequiredContext(name)` 处理中文报错，删除 22 份手写包装。
- 34 处 `createRefEffect` 逐步替换为两段式 ref 指令工厂；`mergeRefs` 与原生 `ref={[a,b]}` 能力重叠，先试点再删。
- `queueMicrotask` 生命周期模拟（Resizable/Questionnaire/菜单焦点）改 `onSettled`/`onFlush`。
- effect 回写派生状态清单（Tabs/Combobox/Accordion/Carousel/Questionnaire）逐个改派生 signal/memo，并保留失败用例。
- 38 处用户回调后的状态写入改用 `onFlush`，覆盖异步 `onOpenChange`/`onValueChange` 场景。

### 批次 4：功能对齐与 API 收敛（1–2 周）

- Image 改用 `useHead` + `isHydrating()`，拆 dev/loader；删除 `img.src = img.src`。
- Field 家族补 Base UI Field 的 id/aria 聚合；Collapsible 补动画/data-state；Progress 补 indeterminate/complete。
- Select 键盘补 Home/End/PageUp/PageDown/typeahead；DataTable 受控 state 切片与响应式 columns（按需，不照搬 TanStack API）。
- API 裁剪：移除/弃用 `allowPropagation` no-op、Select `mounted`/`placement` 兼容字段；统一 Popover/Tooltip/HoverCard 的 `ChangeEventDetails`。
- 缺失组件决策：Command、Menubar、NavigationMenu、Chart、InputOTP——先按“功能复刻”排优先级，不要为补全名字引入上游运行时。

### 批次 5：工具、测试、文档（持续）

- **AST 守卫**替代逐行正则：见 §10.2；先以 warning 模式跑一周，再转 error。
- **CI/门禁**：补 `pr-check.yml` 的 paths（SSR/dev/vite.shared/docs/dev）；`check-branches` 改 AST 并覆盖 positioner；`check-solid-apis`/`check-docs` 升级；`dev/` 接入 tsc/build/冒烟；positioner 加覆盖率与诊断守卫。
- **测试反固化**：`tests/utils` 提供统一 flush 入口；“测试只断言用户可观察结果”；禁止把中间态/实现细节写成 expected；逐步把 10,105 次 `flush()` 收敛到 helper。
- **diagnostics 门禁**：测试环境开启 Solid dev diagnostics + attribution，遇到 `EFFECT_RELAY_TEAR`/`REACTIVE_WRITE_IN_OWNED_SCOPE`/`STRICT_READ_UNTRACKED`/`HUGE_FAN_OUT` fail；按 `skills/reactivity-diagnostics` 修复，不允许 allowlist 消音。
- **文档**：补齐 dialog/select/popover/tooltip 的 DESIGN；更新 AGENTS 的“Solid 2 惯用法”章节（memo-omit 反例、ref 指令工厂、context 无默认、onFlush、createProjection）；校准 SOLID2_MIGRATION.md 的“已完成”表述。
- **文档纠错**：`docs/architecture.md:132` 仍在教“ref 回调里 onCleanup”；`SOLID2_MIGRATION.md:5,50` 自相矛盾、计数过期；`vitest.config.ts` 阈值注释过期。

---

## 10. 验证与回归建议

### 10.1 SSR / hydration 矩阵

建议新增 `check-ssr-matrix.mjs`：对 60 个根组件分别渲染关闭态与有意义的打开态；对每个用例 `renderToString` 后 `hydrate` 到同一容器，断言无崩溃、无 hydration warning、关键 ARIA 与内容存在。至少覆盖：Drawer、DatePicker、TimePicker、Dialog(defaultOpen)、Sheet(defaultOpen)、Popover(defaultOpen)、AlertDialog、Select(open)、Combobox(open)、HoverCard(open)、Toaster + Toast。

### 10.2 AST 守卫（建议的 8 条规则）

| # | 规则 | 检测方式 | 当前命中 | 门禁动作 |
| :-: | :--- | :--- | ---: | :--- |
| 1 | 组件/hook 体顶层访问 `document`/`window` | 函数体直接语句/变量初始化器（排除 typeof 守卫） | 2 | error（P0） |
| 2 | `createEffect` 单参数 / compute 写信号 | 参数个数 + compute AST 内 setter/赋值 | 0 / 0 | error（诊断 MISSING_EFFECT_FN/REACTIVE_WRITE） |
| 3 | `createMemo(() => ({ ...omit(...) }))` | 对象字面量 + spread omit | 233 | error（提示直接 spread） |
| 4 | `createContext<T | null>(null)` + 手写 throw wrapper | 类型参数 union null + 相邻函数 | 30 / 22 | warn → error |
| 5 | ref 回调内 `onCleanup`/`createX` | JSX ref arrow body | 0 | error（诊断） |
| 6 | `untrack(() => setX(...))` | call 内 setter | 0 | error |
| 7 | `createSignal(untrack(() => props.x))` | seed 模式 | 21 | warn（建议 `createSignal(fn)`） |
| 8 | `useHead` 缺失的 head 写入 / `img.src = img.src` | 文本 | 1 | warn/error |

实现建议：用 `@typescript/typescript6` 解析（仓库已有），在 `check:ci` 中运行；规则先只报新增违规（baseline 文件），避免一次性 233 处阻塞 CI。

### 10.3 诊断与性能预算

- **诊断**：`tests/utils/diagnostics.ts` 已捕获 `[CODE]`；把 `diagnostics.allowlist` 保持为空，并在 CI 的 dev 构建中开启 `solid-js` 诊断与 `solid-js/attribution`（仅测试环境）。目标 code：`EFFECT_RELAY_TEAR`、`REACTIVE_WRITE_IN_OWNED_SCOPE`、`STRICT_READ_UNTRACKED`、`HUGE_FAN_OUT`、`WIDE_SCOPE_DEPS`、`GRAPH_GROWTH`、`IMMUTABLE_UPDATE_IN_STORE`、`UNSTABLE_LIST_IDENTITY`、`CLEANUP_IN_FORBIDDEN_SCOPE`、`PRIMITIVE_IN_EFFECT_CALLBACK`、`MISSING_EFFECT_FN`。
- **性能预算**（建议写入 docs/architecture 或测试注释）：
  - pointermove/scroll 热路径：每帧 `getBoundingClientRect`/`getComputedStyle`/`clientWidth` ≤ 1 次；
  - 200 项列表：一次方向键/选中触发的 item effect ≤ 1（目标 0，靠 projection/派生）；
  - data-table：选择 1 行只重跑 1 行；过滤一次不出现空页中间态；
  - memo-omit 计数 = 0；`createSignal(untrack(props))` 计数 = 0；
  - SSR：60/60 根组件可 `renderToString`，open 态覆盖 ≥ 12 个浮层。
  - positioner：一次 update 的 `getComputedStyle` 调用与祖先深度无关（缓存后为 0/次）；改 placement 不新增 window 监听。

### 10.4 测试改造

- 在 `tests/utils` 增加 `renderAndFlush` / `fireEventAndFlush` / `setSignalAndFlush`；新测试禁止裸 `flush()`（存量逐步迁移）。
- 断言升级：从 `expect(el).toHaveAttribute(...)` 转向“键盘后焦点/选中/ARIA 三者一致”“表单提交 FormData”“SSR HTML 与客户端首帧一致”。
- 对使用 `setTimeout`/`rAF` 的组件，优先 `vi.useFakeTimers()` + 明确推进；不要用真实等待。
- 每个 P0/P1 修复必须先提交一个失败用例（`TESTING.md` §7 已有要求）。

### 10.5 建议的 CI 顺序

~~~bash
bun run check:ci        # tsc + biome + solid2/docs guards + 新增 AST guard
bun run test:coverage   # 百分比地板
bun run check:branches  # 精确分支门禁
bun run build           # client + SSR + dev 产物
bun run check:build     # 含 SSR matrix/hydration/产物守卫
~~~

---

## 11. 附录

### 11.1 审查组与发现计数

| 组 | 范围 | P0 | P1 | P2 | P3 | 合计 |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| overlay | alert-dialog / dialog / drawer / hover-card / popover / sheet / tooltip | 1 | 1 | 7 | 6 | 15 |
| menu | combobox / context-menu / dropdown-menu / select | 0 | 1 | 13 | 6 | 20 |
| form | button / checkbox / field / input / radio / slider / switch / toggle 等 14 个 | 0 | 1 | 7 | 5 | 13 |
| nav | accordion / carousel / resizable / scroll-area / sidebar / tabs 等 12 个 | 0 | 2 | 8 | 8 | 18 |
| display | alert / avatar / data-table / image / table 等 16 个 | 0 | 2 | 9 | 2 | 13 |
| feedback | message / message-scroller / questionnaire / toast | 0 | 2 | 6 | 4 | 12 |
| datetime | calendar / date-picker / time-picker | 1 | 2 | 6 | 8 | 17 |
| positioner | create-positioner / auto-update / middleware / tests | 0 | 3 | 6 | 6 | 15 |
| infra-tests | tests / CI / build / docs / dev | 0 | 4 | 8 | 6 | 18 |
| **分组原始合计** | | **2** | **18** | **70** | **51** | **141** |

> 上表是**分组原始计数**。合并重复项后，本报告正文列出：P0 1 条（overlay 与 datetime 独立复现，合并）、P1 19 条、P2 80 行（5.1–5.9 按模式聚合，含少量跨节引用）、P3 42 条；出现过的唯一 ID 约 145 个。根层另有 S2-SYS（15）系列系统性问题，不计入分组表。

### 11.2 关键复现命令

本次审查的 SSR 复现脚本（临时文件，不随仓库交付）：

~~~bash
# 1) 静态门禁（本次实测通过）
bun run check:ci

# 2) SSR 崩溃（本次实测；脚本内容见正文 §3）
node /tmp/solid2/probe-ssr.mjs

# 3) data-table 过滤中间态（display 组探针）
cd /tmp/probe && bun --conditions=browser p3.ts

# 4) 函数式 setter 累积语义（nav 组探针）
bun --conditions browser /tmp/probe/setter.ts

# 5) 扫描（本报告统计口径）
node /tmp/solid2/scan.mjs
node /tmp/solid2/scan-memo.mjs
node /tmp/solid2/component-metrics.mjs
~~~

### 11.3 与既有 AUDIT_REPORT 的关系

- `AUDIT_REPORT.md`（2026-11-24 起，76 批）覆盖的是**通用正确性/无障碍/交互**缺陷，并已修复大量 P0/P1。本报告不重复其已修复项，只补充 Solid 2 原生化、性能、SSR 与兼容层问题；两者重叠处已标注“补充/残留”。
- 本报告纠正了既有报告中的两处结论：① “SSR 已补齐”（4.8-7）——实际只覆盖 7 个非浮层组件，浮层/日期组件在 `renderToString` 下崩溃；② “Presence 已统一”（批次 31/32）——HoverCard 仍是第 4 份手写实现，Dialog/Drawer 也各自维护 animationDone。
- 既有报告记录的门禁基线（99.9% 覆盖率、5,000+ 用例）仍然有效；本报告的所有结论以源码、安装版类型/实现、`renderToString` 与 `/tmp` 探针为依据。

### 11.4 参考资料

- Solid 2 文档：`documentation/solid-2.0/01-reactivity-batching-effects.md`、`02-signals-derived-ownership.md`、`03-control-flow.md`、`04-stores.md`、`05-async-data.md`、`06-actions-optimistic.md`、`07-dom.md`、`08-dev-diagnostics.md`、`09-typescript-jsx.md`、`MIGRATION.md`（本地 `/tmp/solid/documentation/solid-2.0/`）。
- Solid 2 示例：`/tmp/solid/examples/{todos,hackernews,board,chat,effect,rendering,...}`。
- 安装版实现：`node_modules/solid-js`、`node_modules/@solidjs/web`、`node_modules/@solidjs/signals`；关键证据：`@solidjs/web/dist/web.js:692` 的 spread/OmitView 快路径、`solid-js/CHEATSHEET.md` 的 Form inputs / directives / diagnostics；`skills/reactivity-diagnostics/SKILL.md`。
- 上游语义：Base UI Field/Select/Combobox/Calendar 文档与 shadcn 组件页（审查期间离线对照；本报告只引用行为语义，不复制实现）。

### 11.5 审查产物

- 主报告：本文件 `SOLID2_AUDIT_REPORT.md`。
- 分组原始记录（审查过程产物，不随仓库交付）：`/tmp/solid2/audit/{overlay,menu,form,nav,display,feedback,datetime,positioner,infra-tests}.md`。
- 扫描脚本与原始数据：`/tmp/solid2/{scan,scan-memo,scan-reactive,scan-ssr,scan-cleanup,component-metrics}.mjs`、`scan.json`、`scan-reactive.json`。
- 文档摘要：`/tmp/solid2/RUBRIC.md`（Solid 2 规则、示例与诊断码映射）。

---

*报告完。建议先合入批次 0，再按批次 1→5 推进；每次只做一件事，用失败用例与门禁证明修复。*

## 复核：早期“剩余项”当前状态（2026-12-02）

早期表中以下条目在后续批次已修复或已不成立，原文保留作历史记录：

| 条目 | 当前状态 |
| --- | --- |
| S2-FORM-02 RadioGroupItem 逐项 querySelectorAll | 已由组级 tabStop memo + 渲染期 tabindex 取代（第八十九批） |
| S2-FORM-03 原生 click 抢跑 | 已改 JSX 组合处理器（第六十五批） |
| S2-FORM-10 / 13 Checkbox DOM 事件与 name 回退 | 已修复（omit onCheckedChange、仅显式 name 提交） |
| S2-display-04 表头对象重建 | 已按 column 身份 WeakMap 缓存 |
| S2-display-05 行选择读整表 | 已用 createProjection 按 id 分片 |
| S2-display-09 ImageElement 重复赋值 src | 已删除 |
| S2-display-12 LCP / dev 校验在 memo 内执行 | LCP 与 dev 校验均已移到 effect（第九十四、一百一十三批） |
| S2-DT-03 Calendar 无网格/roving/键盘 | 已具备 role=grid、roving tabindex 与键盘矩阵 |
| S2-DT-04 翻月重建 42 格 | 已按周缓存单元格（第八十七批） |
| S2-DT-05 多月重复导航 | 已只保留第一月导航（第九十一批） |
| S2-nav-03 ScrollArea 双轴 metrics fan-out | 已加字段 equals（第八十二批） |
| S2-nav-04 orientation 切换后旧轴测量 | 已改 createEffect（第七十九批） |
| S2-nav-05 Carousel 影子 count / visibleCount 重复 | 已用函数式 setter 并收敛 context（第七十七、七十八批） |
| S2-nav-07 Sidebar 用 hidden 隐藏 tooltip | 已改 Tooltip disabled（第九十三批） |
| S2-nav-10 useIsMobile SSR 分叉 | 已用 matchMedia + onSettled |
| S2-MENU-02 外部点击 4 份实现 | 已抽 useOutsidePress |
| S2-MENU-05 Select item 读整表 | 已用 itemFlags projection |
| S2-MENU-10 焦点归还重复 | 已抽 useMenuFocusReturn |
| S2-MENU-11 菜单聚焦 queueMicrotask | 已改 onFlush（第一百零三批） |
| S2-MENU-12 Combobox 手写宽度测量 | 已用 matchWidth（第八十批） |
| S2-MENU-13 Select 每帧样式读取 | border 宽度已按容器缓存（第八十一批） |
| S2-MENU-15 Select default 快照 | 已改为 writable derived signal（迁移收尾批次） |
| Playwright 示例审计 | 59 页 0 console error/warning、0 个长任务 ≥200ms、0 页加载 ≥2s |
| 默认值 untrack 快照收尾 | 全部 signal seed 改为 writable derived signal；usePresence 初始状态不再快照 visible |
| State 原语选型审计 | 转入后续版本计划：`SOLID2_FOLLOWUPS.md` |
| S2-MENU-17 ContextMenu fallback anchor effect | 已改派生 memo（第一百零五批） |
| S2-overlay-02 DialogSurface cachedChildren | 已删除缓存，children 响应式 |
| S2-overlay-03 Popover 原生属性 / onKeyDown 覆盖 | 已修 |
| S2-overlay-04 HoverCard 第 4 份 Presence | 已统一到 usePresence |
| S2-overlay-15 Dialog/Drawer Presence 多份实现 | 已统一到 usePresence（第一百一十六、一百一十八批） |
| S2-SYS-04 强制 context 重复包装 | Accordion/Tabs/Carousel/Dialog/Sidebar/ScrollArea/TabsList/DialogContent/TimePicker/Slider/Progress/Avatar/Collapsible 已迁移 |
| S2-SYS-06 allowPropagation no-op API | 已从代码中移除 |
| S2-SYS-08 children 冻结 | 已改响应式 children（第八十八批） |
| S2-FB-02 Toast 单一 paused 布尔 | 已改多源 Set |
| S2-FB-03/04 Toast 复活与硬编码 200ms | 已支持同 id 复活；animationend 优先 |
| S2-FB-06 / 07 Questionnaire 双 effect / 注册表 | 已合并 effect 并改函数式 signal（第七十五、七十六批） |
| S2-FB-08 message-scroller 热路径 | contentBottom O(1)、padding 缓存、锚点增量扫描、visible ids equals 已修 |
| S2-FB-10 inert effect 双写 | 已删除 effect |
| S2-FB-11 手写 bound-handler | 已统一 callEventHandler |
| S2-POS-01 / 03 / 04 / 12 / 14 | 已修（第六十三、六十四、六十六、七十二、七十三批） |
| S2-POS-02 每帧重复测量 | 祖先 scroll rAF、样式帧缓存、包含块祖先缓存已修（第一百零九、一百一十五批） |
| S2-POS-07 arrow 数据未接线 | 已修复：Positioner 暴露 arrow 访问器，TooltipArrow 读取 arrow.x + floating 宽度计算对齐偏移 |
| TooltipContent 卸载后 ctx.floating 仍指向 detached 节点 | 已修复 | 组件 owner onCleanup 清空 floating；新增关闭卸载后断言 |
| Select labelOf 每次 items.find 全表扫描 | 已修复 | 新增 itemLabelMap memo，label 查询 O(1) |
| 共享 hooks 未在使用者文档中说明 | 已补 | docs/hooks 增加 useOutsidePress/usePresence/useHoverIntent/useMenuFocusReturn/useFocusTrap |
| S2-MENU-09 子菜单登记 effect 依赖父 openPopupState，存在互写回环 | 已修复 | effect 只跟踪自身 open/id，父状态用 untrack 读取；362 菜单用例通过 |
| Calendar 跨月聚焦依赖 queueMicrotask | 已修复 | useCalendarFocus.focusDate 改用 onFlush，等本轮提交后再聚焦 |
| Select deferItems 的挂载/预热是两个 effect | 已合并 | 单 effect 同时处理 open 立即挂载与空闲预热，timer cleanup 仍生效 |
| Checkbox/Switch disabled 仍 tabindex=0，可被 Tab 聚焦 | 已修复 | disabled 时 tabindex=-1；补 aria-disabled 断言 |
| createRefEffect 的 element signal 在 owner 卸载后仍保留 detached 节点 | 已修复 | 增加 onCleanup 清空 signal 引用（setup teardown 仍由 effect 执行） |
| Tabs getTriggers 每次键盘操作都重新 map 全部 trigger | 已修复 | triggers 改 createMemo，注册表变化前复用视图数组 |
| Questionnaire 导航后聚焦仍用 queueMicrotask | 已修复 | 改 onFlush（删除 token，同 flush 按注册顺序以最后一次为准），581 用例通过 |
| usePresence.skipWhenNoAnimation 只检查 animationName，waitFor=transition 时会误判 | 已修复 | transition 模式按 transitionDuration/transitionProperty 判断；补两类用例 |
| resizable 每个面板注册都排一个初始化微任务 | 已优化 | initializeScheduled 合并为一次；首次初始化前多次注册不再重复排队 |
| positioner scroll rAF 合并缺少回归用例 | 已补 | 同帧多 scroll 只 update 一次；cleanup 取消待执行帧 |
| Select 禁用的选中项 tabindex=0 | 已修复 | tabindex 同时要求未禁用；补禁用选中项断言 |
| ContextMenu activeEntry 反查高亮项也走 orderedItems，注册时触发 DOM 排序 | 已优化 | 反查改用原始 items（顺序无关）；键盘移动仍用 orderedItems |
| ContextMenu 比较器对 detached 节点恒返回 -1，比较关系不自洽 | 已修复 | DISCONNECTED 时返回 0 保持注册顺序；补用例 |
| ContextMenu enabledItems 先排序全部项再过滤禁用项 | 已优化 | 先过滤再排序，禁用项不参与比较 |
| Toast 退场 200ms 在 CSS 与 lifecycle 两处硬编码，存在漂移 | 已修复 | 抽 TOAST_EXIT_ANIMATION_MS；Toast 内联 animation-duration 与移除兜底共用；补样式断言 |
| Toast 默认 animation-duration 覆盖用户 style | 已修复 | 常量默认值放到用户 style 之前，调用方可覆盖 |
| Toast.styles 仍硬编码 duration-200 | 已修复 | 改为 duration-[var(--toast-exit-duration)]，变量由同一常量注入 |
| TooltipContent/usePresence.ts 仅做转出，Presence 实现已统一到 hooks | 已清理 | 删除包装文件；使用方直接 import ~/hooks/usePresence；测试迁移到 tests/hooks |
| ComboboxValue/Chip 用 any 丢失泛型 | 已修复 | 组件改为 T=unknown 泛型，render-prop 获得 T[]；dev 示例显式 <ComboboxValue<string>> |
| ComboboxTrigger 把 MouseEvent 双重断言成 Event | 已清理 | 直接传 event，MouseEvent 本身是 Event 子类型 |
| ComboboxValue 文本结果用 as unknown as JSX.Element | 已清理 | children 支持字符串返回，直接返回 string |
| dev message-scroller 示例有未使用 import/变量，开启 noUnusedLocals 会报错 | 已清理 | 移除未用 cn 与两个未读 status 解构；vite build ./dev 通过 |
| 文档本地相对链接无守卫，accordion.md 已有坏链 | 已修复 | check-docs 增加本地链接存在性校验；修正 accordion 链接 |
| combobox 文档称 ComboboxEmpty 自带 hidden 类需覆盖 | 已修复文档 | 实际实现为 Show 条件渲染，改为准确描述 |
| data-table 文档称头部 Checkbox 不支持 indeterminate | 已修复文档 | 澄清 DataTable headless，半选由调用方 Checkbox.indeterminate 表达 |
| 新增组件目录可能漏登记 docs/components.md | 已加守卫 | check-docs 校验 60 个组件目录均在组件总表中 |
| 用户覆盖 Toast animation-duration 后移除兜底仍是 200ms | 已修复 | lifecycle 新增 exitDuration 选项；Toast 解析用户 style 并同步兜底定时器 |
| usePresence 兜底固定 300ms，自定义退场动画更长时会被提前卸载 | 已修复 | 兜底优先取元素 animation/transition duration+delay 并加 50ms 缓冲；无有效时长回退默认 |
| hooks 文档未说明 Presence 自适应兜底 | 已同步 | 文档补充按实际动画时长计算、无有效时长回退 fallbackMs |
| Presence 在 animation-name/transition-property 为 none 时仍按 duration 等待 | 已修复 | 无实际动画时直接回退 fallbackMs；补两类用例 |
| Calendar.styles 有未被引用的 defaultClassNames 兼容别名 | 已清理 | 全仓无引用；对外公开名为 calendarClassNames |
| 存在 5 个 0 字节且未被引用的 .styles.ts | 已清理 | 删除 Dialog/Image/InputGroup 系列空样式文件 |
| message-scroller 页面挂载时所有离屏实例同步测量，路由点击出现 467ms 长任务/强制 reflow | 已优化 | 首屏离屏实例延迟到 IntersectionObserver 进入视口再应用初始定位；无 IO/零高度回退立即测量；补离屏边界用例 |
| S2-MENU-09 子菜单 effect 互写 | 仍保留单一登记 effect（受控/defaultOpen 需要） |
| S2-SYS-07 异步回调导致内部状态被 hold | 复核不成立：用户回调返回 Promise 时内部写入仍同步执行；Popover async onOpenChange 用例验证 open 正常提交。async 回调中再 `cancel()` 不属于同步事件详情契约 |

