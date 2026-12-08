# @neut/ui 审查报告（2026-12-02）

> 审查对象：/home/thepoy/neut/ui（@neut/ui，60 个组件目录、自研 positioner、hooks、utils、构建与测试）
> 审查基准：SolidJS 2.0.4 官方文档与示例（.tmp/documentation/01–12、MIGRATION.md、.tmp/examples）、安装版 solid-js/@solidjs/web 运行时、Base UI 与 shadcn/ui 的功能语义。
> 关系：本报告是当前唯一有效的审查结论。旧的通用报告（AUDIT_REPORT.md）与 Solid 2 专项报告（SOLID2_AUDIT_REPORT.md）中已落地的修复记录、重复条目和过期计数已清理或归档，见 §11。
> 结论标注：除写“疑似”的条目外，均有源码、探针或门禁实测依据。

## 0. 结论摘要

### 0.1 总判断

**Solid 2 的 API 迁移已经完成；Solid 2 的语义迁移（派生优先、初始化语义、owner/清理、SSR）仍未完成。**

仓库的工程底子依然好于多数手写组件库：Solid 1 遗留 API 零残留，positioner 分层清楚，受控/非受控模式大体统一，测试与覆盖率门禁很强，构建和两级覆盖率门禁当前全绿。

但“全绿”仍然掩盖了一类问题：测试主要验证“元素存在/属性存在/当前实现的顺序”，很少验证“默认值是否只初始化一次、用户 id 是否破坏 ARIA、用户 preventDefault 是否能取消内部行为、关闭态是否仍挂载、SSR 是否真的可用”。本次审查发现的最高优先级问题，大多位于 100% 覆盖的行上。

### 0.2 最高优先级发现

| ID | 级别 | 域 | 位置 | 问题与后果 |
| :--- | :---: | :--- | :--- | :--- |
| P0-01 | P0 | 发布范围 | vite.config.ts、vite.config.ssr.ts、.github/scripts/check-ssr.mjs、check-hydration.mjs | 已修复：build 同时生成 dist/server，exports 提供 node 条件，check:build 跑 SSR 与 hydration；Drawer ref/effect 的 SERVER_WRITE 已消除；SidebarMenuSkeleton 宽度改为固定默认值，消除 SSR/水合随机宽度不一致。 |
| P1-01 | P1 | 全仓默认值 | Switch、Dialog、Popover、Tooltip、Drawer、Select、Combobox、Tabs、Calendar、DatePicker、TimePicker、Checkbox、NumberInput、Collapsible、Toggle、ContextMenu 等 | default* 用 createSignal(() => props.defaultX) 创建，Solid 2 的 writable derived signal 会在依赖变化时重新派生；用户已经操作后，父组件改 default 值会把本地状态覆盖回去。非受控语义被破坏，且与 Accordion/RadioGroup/ToggleGroup 的快照写法不一致。 |
| P1-02 | P1 | Combobox | src/components/combobox/ComboboxContent/ComboboxContent.tsx:12,27-37 | others 没有 omit class/style/id/children，却又在内部 class/style/id 之后展开；用户传 class 会把内置类名整体覆盖，传 style 会覆盖 inner 的 position/overflow，传 id 会覆盖 contentId。探针已复现。 |
| P1-03 | P1 | ARIA / id | DialogTitle、DialogDescription、AlertDialog、Sheet、PopoverContent、TooltipContent、SelectContent、TabsTrigger/TabsContent、AccordionContent、CollapsibleContent、ContextMenu/DropdownMenu 的 Item/Label | 内部 id 先写、rest 后展开，用户传 id 覆盖后，aria-labelledby/aria-describedby/aria-controls/aria-activedescendant 仍指向被覆盖的内部 id。探针：DialogTitle id=custom-title 时 surface 的 aria-labelledby 仍为 cl-0，页面不存在该 id。 |
| P1-04 | P1 | Select 无障碍 | src/components/select/SelectTrigger/SelectTrigger.tsx:62-78；SelectItem.tsx:31-52 | 触发器没有 aria-activedescendant，选项也没有稳定 id；选中项 tabindex=0，与“焦点留在触发器、文档级键盘处理”的模型冲突。读屏无法知道当前高亮项，Tab 还会落到选项。探针已复现。 |
| P1-05 | P1 | 事件契约 | DialogOverlay:27-34、DialogClose、SidebarTrigger:19-24、TabsTrigger:79-85、CollapsibleTrigger:9-14、ContextMenuPopupSurface:175-178 | 组件宣传“用户 preventDefault 可取消内部行为”，但这些位置先执行内部动作，或执行后不检查 defaultPrevented。用户无法阻止关闭/切换/激活。 |
| P1-06 | P1 | Field | src/components/field/Field/Field.tsx:6-21；FieldError.tsx:8-44；FieldDescription/FieldLabel | Field 家族没有 context、没有生成/注册 id、没有把 description/error 关联到控件，也没有 aria-invalid 聚合。Base UI Field 的核心语义缺失，目前只是样式壳。 |
| P1-07 | P1 | Accordion | src/components/accordion/AccordionTrigger/AccordionTrigger.tsx:14-43 | 组件类型是多态 div，实际渲染 h3>button；nativeButton 未使用；others 全部落在 h3，id/aria-label/style/data-* 不在按钮上。用户给触发器加 aria-label 时，读屏读不到。测试已把 id 落 h3 固化为契约。 |
| P1-08 | P1 | Collapsible | Collapsible.tsx:8-27；CollapsibleTrigger.tsx:9-24 | 根 keepMounted 未从 rest 摘出，实际输出 keepmounted="" 到 DOM；没有 data-state/高度动画；Trigger 先 setOpen 再回调用户 onClick，且不检查 defaultPrevented。 |
| P1-09 | P1 | DataTable | src/components/data-table/createTable.ts:66-80；createRowModel.ts:83-95 | pageRows 做了读时钳制，但 getCanPreviousPage/getCanNextPage/previousPage/nextPage 仍读未钳制的 state.pagination().pageIndex。过滤把页数从 5 降到 2 后，上一页会从 5 递减到 4、3、2，页面内容早已是最后一页。 |
| P1-10 | P1 | Select 生命周期/性能 | src/components/select/SelectContent/SelectContent.tsx:260-314；useSelectContent.ts:95-113 | 关闭态不卸载 Portal，所有 SelectItem 常驻；外层用 visibility:hidden 隐藏；createPositioner 的 autoUpdate 在关闭态仍然挂在祖先/窗口上。每个 Select 在首屏即产生定位观察器与数百个选项节点。 |
| P1-11 | P1 | 默认值合并 | DialogOverlay:8、DialogContent:9、SheetContent:13-16、ComboboxContent:8-11、SidebarProvider:15、DatePicker showOutsideDays 等 | merge 的默认值会被显式 undefined 覆盖。内部包装组件把 props.x 原样传下去时，DialogOverlay dismissOnOverlayClick=undefined 会关闭默认关闭行为；DialogContent showCloseButton=undefined 会隐藏关闭按钮；Sheet side=undefined 会丢掉 right。 |
| P1-12 | P1 | Calendar | CalendarMonth.tsx:145-168；useCalendarFocus.ts:44-95；CalendarDay.tsx:70-110 | 外部切换 month 后 focusedDay 仍停在旧日期，键盘从旧月份继续移动；showOutsideDays=false 只加 invisible，格子和按钮仍在可访问树/Tab 序列；左右方向键不考虑 RTL；每格渲染时 new Date() 求今天。 |
| P2-01 | P2 | 浮层/事件 | DrawerContent.tsx:21-23,63-103；ContextMenuPopupSurface:175-178 | DrawerContent 的 rest 先展开，内部 style/onTransitionEnd 后写且未组合，用户 style 和 onTransitionEnd 被静默丢弃；菜单 onKeyDown 在用户 preventDefault 后仍继续内部键盘处理。 |
| P2-02 | P2 | 可访问名/滚动 | ScrollArea.tsx:64-85；ScrollBar.tsx:80-117；SliderThumb.tsx:30-56；Checkbox.tsx:100-115；Switch.tsx:80-106 | ScrollArea viewport 有 focus-visible 样式但不可聚焦；ScrollBar 的 aria-hidden 是恒不成立的死三元；Slider 根 aria-label 不会传给每个 thumb，且 user rest 可覆盖 aria-valuenow；Checkbox 自引用 aria-labelledby 仍可能得到空名字；Switch 无默认 id 时 label for 无法关联。 |
| P2-03 | P2 | 受控输入 | Input.tsx:90-104；NumberInput.tsx:190-235 | 已修复：Input 的 onInput/onChange 第二参透传 Event，受控父组件可复位 DOM；NumberInput 表单值改 hidden 原始数字，加减按钮 aria-label 可本地化，按钮步进/输入/失焦都把事件写入 ChangeEventDetails。 |
| P2-04 | P2 | 日期/时间 | DatePicker.tsx:16-23,82；TimePicker.context.ts:54-61；time-picker.utils.ts:35-50 | DatePicker 每次显示都新建 Intl.DateTimeFormat；TimePicker 以创建时刻为 baseDate，长期挂载/SSR 后日期陈旧；getUnitLabel 每次 new Intl.DisplayNames。 |
| P2-05 | P2 | Toast/i18n | Toaster.tsx:17-24；Toaster.utils.ts:93-103；ToastViewport.tsx:60-70；组件内多处 aria-label | Toaster 的 dir 在组件创建时快照，SSR 输出 ltr、客户端 rtl 时 hydration 属性不一致；Notifications、Close、Previous month、Select、Toggle options 等大量英文硬编码，中文项目无法本地化，且部分没有可覆盖的 prop。 |
| P2-06 | P2 | 维护性 | message-scroller.anchoring.ts（219 行；prepend/补滚/默认定位/锚点动作/首屏延迟/命令包装/内容变化/resize 分别拆到对应模块）、Combobox.tsx（139 行；activeIndex/分组过滤/item flags/选项 id/禁用登记/value/开关与滚动锁拆到对应 hooks）、SelectContent.tsx（206 行；键盘/滚动已拆到 useSelectKeyboard/useSelectScrollActive）、useMessageScrollerEngine.ts（184 行；观察器接线拆到 useMessageScrollerEffects）、NumberInput.tsx（90 行；状态/交互拆到 useNumberInputModel/useNumberInputHandlers） | 单函数远超 AGENTS 的 20 行约束，且没有“不可拆分理由”；这些函数同时承担状态机、DOM 测量、事件接线、渲染决策，修改风险高。 |
| P2-07 | P2 | 测试门禁 | tests/、.github/scripts/check-solid-apis.mjs、check-branches.mjs、vitest.config.ts | 10,249 次 flush 分布在 459 个测试文件；check:solid2 仍是 7 条逐行正则；check:branches 已同时覆盖 src/ 与 packages/positioner/src/；SSR/hydration 检查已恢复；测试把若干错误语义固化成契约。 |
| P2-08 | P2 | shadcn 覆盖 | src/components | NativeSelect、Meter、CheckboxGroup、InputOTP、Toolbar、Direction、Command、Autocomplete、Menubar、OTPField 已在工作区实现，但按本轮要求不计入提交（源码保留为未跟踪文件）；仍缺少 NavigationMenu、Chart 等高价值组件；已有组件的 Field/Calendar/Collapsible/Progress/Select/DataTable 功能语义仍有缺口。 |
| P3-01 | P3 | 冗余/死代码 | QuestionnaireNavigation:70-76；ScrollBar:87-96；usePopoverContent:45；useSelectContent:28-34；Popover/Drawer 两套 NESTED_FLOATING_SELECTOR | 手写 bound-handler 分发已改 callEventHandler；嵌套浮层选择器已抽共享 floating-layer；Select mounted 兼容字段已移除；ScrollBar 的 aria-hidden 死三元已在 P2 批次修复；Combobox 的 optionIds 改为引用计数释放、disabledMap 注销时删除 key。 |

### 0.3 三个根因

1. **把 Solid 2 的 writable derived signal 当成“默认值快照”**：createSignal(() => props.defaultX) 在 Solid 2 中会持续跟随依赖；setter 只是临时覆盖，依赖再次变化时会重新派生。默认值语义因此从“初始值”变成了“可被父组件随时改写的派生状态”。
2. **迁移时保留了“属性先写、rest 后展开”的旧顺序**：这个顺序在 Solid 1 里也危险，在 Solid 2 的显式 undefined/对象 spread 语义下更容易静默覆盖 class/style/id/aria。测试只断言“用户 class 存在”，没有断言“内置 class 仍存在”。
3. **门禁奖励“能跑”而不是“契约正确”**：覆盖率、分支门禁、机械守卫都只证明“执行过/没有旧 API 字符串”，没有覆盖 SSR、hydration、默认值生命周期、用户 id、用户 preventDefault、关闭态挂载。

### 0.4 本轮修复进度（2026-12-02）

本轮按用户要求把 default* 的初始化改为 Solid 文档的 plain form（createSignal(props.defaultX)），没有使用 untrack；测试中通过 spread/Show 传入响应式 default 会按预期触发 STRICT_READ_UNTRACKED，因此测试改为直传静态 props 或直连受控组件，而不是把诊断压掉。

| 条目 | 状态 | 落地 |
| :--- | :--- | :--- |
| P1-01 default* 语义 | 已修复 | 相关组件的 default* 改为 plain form 一次性初始化；Switch/Checkbox/Dialog/Drawer/Select/Combobox/Tabs/Calendar/DatePicker/TimePicker/NumberInput/Collapsible/Toggle/ContextMenu/DropdownMenu/RadioGroup/Slider 等已改；测试不再用响应式 default 验证快照。 |
| P1-02 ComboboxContent | 已修复 | class/style/id/children 从 rest 摘出；class 合并、style 合并、id 内部优先、children 显式渲染。 |
| P1-03 用户 id 覆盖 ARIA | 已修复 | Dialog/AlertDialog/Sheet/Popover/Tooltip/Select/Tabs/Accordion/Collapsible/HoverCard/菜单 Item/Label/Content 的 omit 列表加入 id。 |
| P1-04 Select ARIA | 已修复 | option 生成稳定 id；trigger 输出 aria-activedescendant；item tabindex 固定 -1；补回归测试。 |
| P1-05 事件顺序 | 已修复 | DialogOverlay/DialogClose/CollapsibleTrigger/TabsTrigger/SidebarTrigger/ContextMenuPopupSurface 改为用户先、检查 defaultPrevented；Dialog/Popover/Select/AlertDialog/Sheet 的 Trigger 也改为组合用户 onClick/onKeyDown，可 preventDefault；DialogClose/SheetClose/AlertDialogAction/AlertDialogCancel 统一为用户先、检查 defaultPrevented 再关闭；补回归测试。 |
| P1-08 Collapsible | 部分修复 | keepMounted 不再泄漏；补 data-state；Trigger 事件顺序修复。高度/退场动画仍未实现。 |
| P1-09 DataTable 页码 | 已修复 | pageRows 的 clamped pageIndex 对外暴露，导航和 can* 全部使用它；补初始越界回归。 |
| P1-11 merge 默认值 | 部分修复 | DialogOverlay/DialogContent/SheetContent/ComboboxContent/SidebarProvider 改为 accessor 归一；Avatar size、ItemMedia variant、AlertDialogContent size、Separator orientation、Message align、InputGroupAddon align、ScrollBar orientation、SheetClose/AlertDialogCancel、CarouselPrevious/Next、AttachmentAction 的 variant/size、AttachmentMedia variant、Card size、PaginationLink size、PaginationNext/Previous text、Field orientation、FieldLegend variant、Bubble/BubbleReactions、SidebarMenuSubButton 的默认值、Toggle/ToggleGroupItem 的 type、Questionnaire noValidate、Input type、ImageElement decoding、Switch size、SidebarGroupAction/Label 的 component/children、Carousel 的 disabled 合并、SidebarMenuButton 的默认值也已归一；其余 merge 默认值仍需逐组件排查。 |
| P2-01 ContextMenu keydown / Drawer | 已修复 | 菜单 onKeyDown 检查 defaultPrevented；DrawerContent 合并用户 style，并用 callEventHandler 组合 onTransitionEnd。 |
| P1-06 Field ARIA | 已修复 | 新增 Field context；FieldLabel/Description/Error 注册 id；Field 内 Input 自动接 label for、aria-labelledby、description/error 的 describedby 与 aria-invalid。 |
| P1-07 AccordionTrigger | 已修复 | 交互/ARIA/style/data-* 属性移到 button；用户 id 让位内部 triggerId；nativeButton=false 渲染 role=button 的 span，支持 Enter/Space；用户 onKeyDown 可取消。 |
| P1-12 Calendar | 已修复 | focusedDay 随 month/selected 派生；outside 日期真正 aria-hidden/tabindex=-1/disabled；ArrowLeft/Right 支持 RTL；today 改为渲染时读取，不再在组件创建时快照；新增 today prop 与 previousMonthLabel/nextMonthLabel。 |
| P2 批次 | 已修复 | Checkbox onChange 不再丢弃、aria-labelledby 指向外部 label；Switch 默认 id + 外部 label；Label for 按 id 精确查找；ScrollArea viewport 可聚焦；ScrollBar 死三元清理；Progress data-progressing 改 presence；Slider thumb 属性保护与 labelledby 继承；ComboboxList 只滚列表；DatePicker Intl/占位符缓存；TimePicker DisplayNames 缓存；Popover isVisible 消费；NumberInput 表单值改 hidden 原始数字；Sidebar cookie 补 SameSite/Secure；Input 的 onInput/onChange 第二参透传事件，受控拒绝复位改到批次后 effect（避免同批次误判导致文本闪回）；Textarea 补齐受控复位与 onValueChange 事件；positioner 暴露 rects，TooltipArrow 不再在渲染期读 gBCR；浮层嵌套选择器抽到共享 floating-layer 工具；NumberInput 增加/减少按钮可本地化；Textarea 增加 onValueChange 并接入 Field ARIA；InputGroupAddon 用 data-slot 精确定位控件；QuestionnaireNavigation 统一走 callEventHandler 支持 bound handler；Toaster 的 dir 改为首帧 ltr、挂载后读取文档方向，避免 hydration mismatch；SheetClose/ComboboxClear/QuestionnaireProgress/Pagination/SidebarRail/Breadcrumb 的默认 aria-label 均可覆盖，并有回归测试；Breadcrumb/Pagination 的省略号不再 aria-hidden，sr-only 文案可被读屏读取，装饰图标单独 aria-hidden；SidebarTrigger 补默认可访问名并支持覆盖；ComboboxClear 图标的 className 修正为合法的 pointer-events-none，清除时把点击事件写入 ChangeEventDetails；ComboboxChip 移除时同样透传点击事件；ComboboxInput/ChipsInput 的 focus/click/input 打开事件也写入 ChangeEventDetails。 |
| P2-06 长函数 | 已修复（装配例外） | anchoring/Combobox/SelectContent/engine/NumberInput 的判断与副作用都已拆到独立模块；`createAnchoring` 保留为纯装配函数，并在源码注释说明不再按 20 行规则切分的理由。 |
| P1-10 Select 生命周期 | 已修复（限制） | 传 `items` 且未开 `deferItems` 时，关闭态卸载整个 Portal，选项与 autoUpdate 一起释放；`SelectValue` 从 items 读标签。无 items/deferItems 仍保留选项常驻以保住已注册标签（明确 API 限制：需要关闭态卸载请提供 items），但 `autoUpdate` 改为 `() => ctx.open()`，关闭态不再订阅祖先/窗口；positioner 的 autoUpdate 现支持 accessor。 |
| P0-01 SSR | 暂缓（未打包） | 维护者决定当前版本只发布单份生产产物：`build` 不生成 `dist/server`，`exports` 不提供 `node` 条件，`check:build` 仅校验客户端产物并禁止 `dist/server` 出现；`vite.config.ssr.ts` 与 check-ssr/check-hydration 保留待恢复。此前修复的 Drawer ref/effect SERVER_WRITE 仍保留。 |

验证：组件测试与门禁结果见文末命令记录。

## 1. 范围、方法与基线

### 1.1 范围

| 范围 | 规模 |
| :--- | :--- |
| 组件 | 60 个目录；src 下 1,211 个 .ts/.tsx；组件源码约 3.7 万行 |
| 定位引擎 | packages/positioner/src 17 个文件、约 1,480 行 |
| 跨组件基础设施 | src/utils 12 个文件、src/hooks 9 个文件、src/types 2 个文件 |
| 测试 | 466 个组件测试文件 + 14 个 positioner 测试文件；约 9.5 万行 |
| 文档 | docs/ 20+ 份，组件 DESIGN.md 31 份，dev 示例 59 页 |
| 构建 | 单份生产产物 dist/；SSR 配置保留但未接入 |

### 1.2 方法

1. 对照 .tmp/documentation 的 01–12 与 MIGRATION.md，列出本次使用的 Solid 2 判据（§2）。
2. 对 src 与 positioner 做静态扫描：createEffect 参数/写入、createSignal 种子、createMemo 形态、omit/merge 使用、JSX spread 顺序、id/aria 覆盖、document/window 访问、长函数、any/ignore。
3. 在 jsdom + @solidjs/testing-library 下做最小探针，验证旧报告未覆盖的契约：ComboboxContent class/style、DialogTitle id、Collapsible keepMounted、Select aria-activedescendant、Switch default 变化、Checkbox onChange。
4. 逐域阅读 overlay/menu/form/nav/display/feedback/datetime/positioner/infra，并与旧报告去重：旧报告已修复项不重复列为当前问题。
5. 跑当前门禁，记录基线；再跑 build/check:build/check:branches 验证发布形状。
6. 清理旧报告：把已失效的修复批次、过期计数、已修复的 P0/P1 从当前报告移除；历史内容归档，见 §11。

### 1.3 基线（本次实测）

| 命令 | 结果 |
| :--- | :--- |
| bunx tsc --noEmit | exit 0 |
| bunx tsc -p packages/positioner/tsconfig.json --noEmit | exit 0 |
| bunx biome check src tests packages/positioner/src packages/positioner/tests .github/scripts ... | 0 error，19 info（useTemplate） |
| bun run test:coverage | 480 + 14 files，5,674 + 252 tests 全绿 |
| 覆盖率 | statements 99.84%，branches 98.21%，functions 100%，lines 99.98% |
| bun run check:branches | 真实源码构造零遗漏（68 个编译器归因产物、37 个不可达放行、0 未分类） |
| bun run build | exit 0，dist/index.js 39.47 kB（gzip 6.97 kB），单份生产产物 |
| bun run check:build | 通过；dist/server 被显式禁止 |
| node .github/scripts/check-ssr.mjs | 失败：dist/server 不存在，且 @neut/ui 客户端入口在 Node 下触发 Client-only API。属于已声明的“SSR 暂缓”，但说明发布范围未闭合 |

补充计数：测试中 flush( 出现 10,249 次、覆盖 459 个文件；await Promise.resolve() 148 次。

### 1.4 严重度

- P0：发布范围必然失败，或生产环境必然崩溃/数据错误。
- P1：公开契约静默失效、非受控语义错误、关键无障碍阻断、系统性性能问题。
- P2：组件级功能缺口、可访问性/交互缺陷、明显维护风险。
- P3：风格、死代码、文档漂移、低风险清理。

## 2. Solid 2 语义判据与现状

| # | 判据 | 本仓库现状 | 结论 |
| :-: | :--- | :--- | :--- |
| 1 | 导入与 JSX 归属：@solidjs/web；store 从 solid-js | 零残留；check:solid2 通过 | 通过 |
| 2 | createEffect 必须两参数，compute 只读，apply 做副作用并返回 cleanup | 90 个 createEffect 全部两参数；compute 未见写入 | 通过 |
| 3 | 读取滞后于写入，默认微任务批处理 | 实现普遍依赖 flush；测试 10,249 次 flush | 可用但测试耦合严重 |
| 4 | owned scope 不写信号 | 组件体写入基本为零；createSignal(fn) 的依赖写入是另一类问题 | 基本通过 |
| 5 | 顶层不直接读响应式源 | 大部分访问器化；仍有 createSignal(props.defaultValue) 直读（RadioGroup） | 部分 |
| 6 | onSettled 替代 onMount，可返回 cleanup | 51 处 onSettled；清理普遍 | 通过 |
| 7 | ref 回调无 owner；用 ref 指令工厂/onSettled | 34 处 createRefEffect、14 处 mergeRefs、12 处 forwardRef | 兼容层可工作，但非官方形态 |
| 8 | 控制流 For/Repeat/Show/dynamic | For 23 处；无 Index；Repeat 0；dynamic 25 处 | 基本通过 |
| 9 | Context 即 Provider；无默认 context | createRequiredContext 已收敛大部分；仍有个别 null 默认/手写包装 | 部分 |
| 10 | store draft-first；注册表/扇出用 projection | 6 个 store；Select/Combobox/DataTable 已用 createProjection；仍有数组信号注册表 | 部分 |
| 11 | SSR 用 useHead/isHydrating/isServer；渲染期不碰 DOM | 组件体 document 已基本清除；但构建不产出 server，hydration 检查禁用 | 未闭合 |
| 12 | 用 diagnostics 定位缺陷 | 测试只拦截 [CODE] 文本；未开启 attribution；SSR/hydration 不跑 | 工具缺口 |
| 13 | 默认值只在初始化时生效 | 多数用 createSignal(() => props.defaultX)，会跟随父组件变化 | 不通过，见 P1-01 |
| 14 | 用户处理器先执行，preventDefault 跳过内部行为 | Accordion/Checkbox/RadioGroup/ToggleGroup 正确；DialogOverlay/DialogClose/Collapsible/Tabs/SidebarTrigger 不正确 | 不一致 |

## 3. P0：发布范围

### P0-01 SSR / hydration（暂缓：当前不打包 SSR 产物）

**维护者决定（2026-12-08）**：SSR 产物结构尚未整理完成，不作为发布特性。`build` 只产出单份生产客户端产物，`exports` 不提供 `node` 条件，`check:build` 只校验客户端产物并显式禁止 `dist/server`；`vite.config.ssr.ts` 与 `check-ssr` / `check-hydration` 保留供后续恢复，恢复前不接入 `build` / `check:build`。

**此前已完成的准备（保留在源码中）**：

- `bun run build` 先构建客户端，再用 `vite.config.ssr.ts` 生成 `dist/server`；
- `package.json` 的公开入口全部增加 `node` 条件；
- `check:build` 依次执行产物形状、SSR 冒烟、hydration 冒烟；
- 修复 `createRefEffect` / DrawerContent / usePresence 在服务端 render 阶段写 signal 的 `SERVER_WRITE`；
- `check-ssr` 在 `--conditions=development` 下运行并拦截服务端诊断。

以下为修复前的问题记录。

**位置**：

- vite.config.ts：只 build 客户端产物，solidPlugin({ ssr: true }) 仅用于 hydratable client。
- vite.config.ssr.ts：文件保留，注释明确“暂缓，不接入 build”。
- package.json：exports 只有 types/import，没有 node/server 条件。
- .github/scripts/check-ssr.mjs、check-hydration.mjs：顶部注释“暂缓”，check:build 显式禁止 dist/server。

**现象**：

- node .github/scripts/check-ssr.mjs 在 dist/server 不存在时失败；即使手动构建 server，脚本也会从 @neut/ui 的客户端入口解析，触发 Client-only API。
- SSR 消费者无法 import 包；SSR 页面里的 Select/DatePicker/Dialog 等无法首屏输出。
- 仓库内已有 SSR 安全代码（useFocusTrap、Drawer、ImagePreload useHead）和 hydration-cases 脚本，但没有门禁，回归无保护。

**影响**：

如果 @neut/ui 只承诺 CSR，这应写成明确的发布限制；如果承诺生产可用/SSR，这是 P0。当前文档同时存在“SSR 暂缓”和“SSR 友好”的表述，使用者无法判断。

**建议**：

1. 先在 README/docs 写明当前只支持 CSR，移除“SSR 友好”的模糊表述。
2. 恢复 SSR 时：生成 dist/server、exports 加 node 条件、check-ssr 覆盖全部根组件（含打开态 Drawer/DatePicker/Popover/Dialog），check-hydration 接入 check:build。
3. 用 isHydrating/useHead 处理首帧差异；Toaster 的 dir 等创建期快照改为 SSR 安全默认 + onSettled 校正。

## 4. P1：行为契约与系统性缺陷

### P1-01 default* 被 writable derived signal 变成可被父组件改写的状态

**位置（同类写法，非全部）**：

| 组件 | 文件:行 |
| :--- | :--- |
| Switch | src/components/switch/Switch.tsx:29-32 |
| Checkbox | src/components/checkbox/Checkbox/Checkbox.tsx:35-38 |
| Dialog | src/components/dialog/Dialog/Dialog.tsx:18-22 |
| Popover | src/components/popover/Popover/Popover.tsx:33-36 |
| Tooltip | src/components/tooltip/Tooltip/Tooltip.tsx:45-47 |
| Drawer | src/components/drawer/Drawer/Drawer.tsx:18-21 |
| Select | src/components/select/Select/Select.tsx:42-45 |
| Combobox | src/components/combobox/Combobox/Combobox.tsx:43-47 |
| Tabs | src/components/tabs/Tabs/Tabs.context.tsx:68-71 |
| Calendar | src/components/calendar/Calendar/Calendar.tsx:74-78 |
| DatePicker | src/components/date-picker/DatePicker/DatePicker.tsx:51-55 |
| TimePicker | src/components/time-picker/TimePicker/TimePicker.context.ts:53-56 |
| NumberInput | src/components/number-input/NumberInput/NumberInput.tsx:47-50 |
| Collapsible | src/components/collapsible/Collapsible/Collapsible.tsx:9-12 |
| Toggle | src/components/toggle/Toggle/Toggle.tsx:27-29 |
| ContextMenu/DropdownMenu/Sub | 各自 defaultOpen 的 createSignal(() => props.defaultOpen ?? false) |

**问题**：

Solid 2 的 createSignal(fn) 是 writable derived signal：读取时跟随 fn 的依赖，setter 只是覆盖当前值；依赖再次变化时会重新派生。对 default* 使用它，意味着：

- 父组件第一次改 default 值，未操作过的组件会跟着变；
- 用户已经点击/选择后，父组件再改 default 值，本地状态仍会被覆盖回 default；
- 这与 Accordion（untrack 快照）、RadioGroup（createSignal(props.defaultValue)）、ToggleGroup（createSignal(toArray(...))）不一致，也与 Base UI/React 的 default* 初始化语义不一致。

**探针**：

    render(() => <Switch defaultChecked={def()} />)
    // 初始 true，点击一次 -> false
    setDef(false) -> aria-checked=false
    setDef(true)  -> aria-checked=true   // 用户操作被父组件 default 覆盖

tests/components/switch/switch.test.tsx:205 目前把“defaultChecked 变化时重新派生”写成契约，等于固化了错误语义。

**修复**：

- 默认值用 plain form 一次快照：createSignal(props.defaultX)；如果默认值是对象/数组，再在初始化时做必要拷贝。不要用 untrack 包一层来消除诊断；诊断应通过传入静态/非响应式初始化值或修正测试上下文解决。
- 只有在明确需要“派生默认值”的组件才保留 derived，并在文档/类型上改名，不要继续叫 default*。
- 补回归：用户操作后修改 default 不应改变当前状态；未操作时是否跟随 default 需按 Base UI 契约统一。
- 删除/改写 Switch 的“重新派生”测试。

### P1-02 ComboboxContent 的 rest 覆盖内部 class/style/id

**位置**：src/components/combobox/ComboboxContent/ComboboxContent.tsx:12,27-37。

**问题**：

    const others = omit(merged, "side", "align", "alignOffset", "sideOffset");
    ...
    <div
      id={ctx.contentId}
      class={cn("group/combobox-content ...", merged.class)}
      {...others}
    />

others 仍包含 class、style、id、children。Solid 的 spread 在显式属性之后，最终写入的是 others 的值：

- class：内置的 group/combobox-content、max-h、ring、动画类全部丢失，只剩用户 class；
- style：inner 的 position:relative、width、max-height、overflow 全部丢失；
- id：contentId 被用户 id 覆盖；
- children：目前依赖 spread 把子节点塞进 div，属于隐式行为，不应与 class/style 一起透传。

**探针**：

    CLASS my-content
    STYLE color: red;
    // 内置 class 与 relative/width/overflow 均不存在

**修复**：

把 children/class/style/id 从 others 中显式摘出；children 放到 JSX 子节点；class 与内置类合并；style 与定位/尺寸样式合并；id 只允许内部使用或在 context 中注册用户 id。补“用户 class 保留内置 class”“用户 style 不破坏定位”的测试。

### P1-03 用户 id 覆盖内部 id，ARIA 关联断链

**位置（同类模式）**：

| 组件 | 文件:行 | 被影响的关联 |
| :--- | :--- | :--- |
| DialogTitle/Description | src/components/dialog/DialogTitle/DialogTitle.tsx:22-26；DialogDescription:22-25 | surface 的 aria-labelledby/aria-describedby |
| AlertDialogTitle/Description | alert-dialog 同名文件 | 同上 |
| SheetTitle/Description | sheet 同名文件 | 同上 |
| PopoverContent | src/components/popover/PopoverContent/PopoverContent.tsx:73-103 | trigger 的 aria-controls |
| TooltipContent | src/components/tooltip/TooltipContent/TooltipContent.tsx:135-170 | trigger 的 aria-describedby |
| SelectContent | src/components/select/SelectContent/SelectContent.tsx:283-310 | trigger 的 aria-controls |
| TabsTrigger/TabsContent | TabsTrigger.tsx:70-79；TabsContent.tsx:30-38 | aria-controls/aria-labelledby |
| AccordionContent | AccordionContent.tsx:127-129 | trigger 的 aria-controls |
| CollapsibleContent | CollapsibleContent.tsx:16-18 | trigger 的 aria-controls |
| ContextMenu/DropdownMenu Item/Label | 各自 id=entry.id / id=generated 后 spread | aria-activedescendant / aria-labelledby |

**探针**：

    <Dialog defaultOpen><DialogContent><DialogTitle id="custom-title">T</DialogTitle></DialogContent></Dialog>
    surface aria-labelledby = cl-0
    title id = custom-title
    document.getElementById("cl-0") = null

**影响**：

用户给标题/内容传 id（很常见，用于外部 aria-labelledby 或测试）时，组件内部关联立即失效。读屏读不到对话框名称、触发器的 aria-controls 指向不存在的节点，axe 的 aria-valid-attr-value 会报错。

**修复**：

- 内部 id 优先：rest 中 omit id；如确实要支持用户 id，让 Title/Content 把实际 id 注册给 context，而不是只注册内部生成值。
- 对所有“内部 id + rest”组件做统一约定：内部 id 不能被 spread 覆盖。
- 增加“用户传 id 后 aria-* 仍指向实际节点”的契约测试。

### P1-04 Select 的焦点/高亮模型与 ARIA 不一致

**位置**：src/components/select/SelectTrigger/SelectTrigger.tsx:62-78；SelectItem.tsx:31-52；SelectContent.tsx:283-310。

**问题**：

- trigger 是 role=combobox，但没有 aria-activedescendant。
- SelectItem 没有 id，无法作为 activedescendant 目标。
- 选中项 tabindex=0（未选中 -1），在关闭态虽然 visibility:hidden 不可聚焦，但打开后选项进入 Tab 序列；而键盘模型是“焦点留在 trigger、document keydown 改 activeValue”。两者冲突。
- 高亮只改变 data-highlighted/背景色，读屏没有“当前选项”的信息。

**探针**：

    trigger aria-activedescendant = null
    options tabindex: [["a","-1"],["b","0"]]

**修复**：

- 根为每个 option 生成稳定 id（沿用 Combobox 的 optionId 模式）。
- trigger 设置 aria-activedescendant={activeItemId}，listbox 仍需 aria-labelledby。
- 删除 SelectItem 的 tabindex=0（或改为真正的 roving focus，二选一，不能混用）。
- 补“方向键移动后 aria-activedescendant 指向当前项”的测试。

### P1-05 事件组合顺序不一致，用户无法 preventDefault

**位置与行为**：

| 组件 | 位置 | 现状 |
| :--- | :--- | :--- |
| DialogOverlay | DialogOverlay.tsx:27-34 | 用户 onClick 先执行，但内部 setOpen 不检查 defaultPrevented |
| DialogClose | DialogClose.tsx:20-24 | 先 setOpen，再 callEventHandler |
| CollapsibleTrigger | CollapsibleTrigger.tsx:9-14 | 先 setOpen，再 callEventHandler |
| TabsTrigger | TabsTrigger.tsx:80-85 | 先 ctx.setValue，再 callEventHandler |
| SidebarTrigger | SidebarTrigger.tsx:19-24 | 先 callEventHandler，但随后无条件 toggleSidebar |
| ContextMenuPopupSurface | ContextMenuPopupSurface.tsx:175-178 | 用户 onKeyDown 后无条件 runtime.onKeyDown |
| DialogTrigger/PopoverTrigger/SelectTrigger | 各自 useXxxTrigger | 内部 addEventListener 与用户 JSX onClick 并行，用户无法取消内部动作 |

**影响**：

AGENTS 明确规定“先 callEventHandler(user, event)，用户 preventDefault 表示我自己处理、此时跳过内部逻辑”。上述位置违反该约定，导致受控/自定义交互无法拦截，测试也把错误顺序写成契约（CollapsibleTrigger.test.tsx:130）。

**修复**：

统一为“用户处理器 -> 检查 defaultPrevented -> 内部动作”；对 addEventListener 形态，要么允许调用方通过传入 handler 拦截，要么在文档里明确“不可取消”，并不要把 onClick 暴露成可组合 prop。

### P1-06 Field 家族没有 Base UI Field 的核心语义

**位置**：src/components/field/Field/Field.tsx:6-21；FieldError.tsx:8-44；FieldDescription/FieldLabel。

**问题**：

- 没有 Field context，不生成/注册 field id。
- FieldLabel 没有把 for/htmlFor 指到控件。
- FieldDescription/FieldError 没有 id，也没有把 aria-describedby 提供给控件。
- Field 不聚合 aria-invalid，错误状态只靠视觉 class。
- FieldError 的 role=alert 正确，但错误与具体控件没有关联。

**影响**：

读屏用户听到输入框时，不知道它的描述/错误；表单校验的可访问性不成立。当前 Field 只是布局/样式组件，名称却承诺了 Field 的行为。

**修复**：

新增 FieldContext：id、labelId、descriptionId、errorId、invalid；FieldLabel/Description/Error 注册 id；控件通过 FieldControl 或显式 aria-describedby/aria-invalid 聚合。或者明确把组件改名为 FieldLayout，并在 docs 中说明。

### P1-07 AccordionTrigger 的 props 落在 h3 而不是 button

**位置**：src/components/accordion/AccordionTrigger/AccordionTrigger.tsx:14-43。

**问题**：

- 类型是 PolymorphicProps<"div">，实际固定渲染 h3>button。
- nativeButton 被 omit，却没有使用。
- others（id、aria-label、data-*、style、onFocus 等）全部展开在 h3；button 只有内部生成的 id 与 data-slot。
- 用户写 <AccordionTrigger aria-label="更多"> 时，读屏读按钮没有名字；写 id 时，外部 label/aria 指向 h3。
- 测试 tests/components/accordion/AccordionTrigger/AccordionTrigger.test.tsx:290-315 已把 id 落 h3 写成契约。

**修复**：

明确 API：要么标题结构由 headingLevel/nativeButton 控制，并把交互属性都放到 button；要么改成真正的多态 button，再由调用方包标题。无论哪种，aria-label/aria-* 必须在可聚焦元素上。

### P1-08 Collapsible 的 keepMounted 泄漏与交互顺序

**位置**：Collapsible.tsx:8-27；CollapsibleTrigger.tsx:9-24；CollapsibleContent.tsx:5-20。

**问题**：

- Collapsible 的 others 没有 omit keepMounted；探针输出 keepmounted=""，内部 prop 泄漏到 DOM。
- 没有 data-state，只有 data-open；没有高度/退场动画，与 shadcn Collapsible 的视觉语义差距明显。
- Trigger 先 setOpen 再用户 onClick，用户无法 preventDefault 取消切换。
- Content 关闭时直接 hidden 卸载（除非 keepMounted），没有 Presence 过渡。

**修复**：

omit keepMounted；补 data-state 与可选的 height 动画（复用 Accordion 的测量/Presence）；事件顺序改为用户先、检查 defaultPrevented。

### P1-09 DataTable 的页码导航与读时钳制不一致

**位置**：createTable.ts:66-80；createRowModel.ts:83-95。

**问题**：

pageRows 用 clamped pageIndex 计算，但：

- getCanPreviousPage: raw pageIndex > 0
- getCanNextPage: raw pageIndex < pageCount - 1
- previousPage/nextPage: 基于 raw pageIndex 增减

当过滤/删除让 pageCount 从 5 变成 2，而 state.pagination.pageIndex 仍是 5 时，页面显示最后一页（clamp 到 1），但“上一页”仍可点击，第一次点击只是把 5 改成 4，内容不变；要连点 4 次才回到 0。受控调用方也可能永远看到 canPrevious=true。

**修复**：

所有导航/判定都基于 clamped index；如果希望 state 同步，使用 onFlush 或显式 setPagination，而不是在 memo 里回写。补“过滤后页码越界”的回归。

### P1-10 Select 关闭态常驻 + autoUpdate 常驻

**位置**：SelectContent.tsx:260-314；useSelectContent.ts:95-113。

**问题**：

- SelectContent 不根据 open 卸载，Portal/选项/DOM 始终存在；关闭态只 visibility:hidden/pointer-events:none。
- createPositioner 的 autoUpdate 只依赖 reference/floating，元素一旦挂载 (关闭态也挂载) 就监听祖先 scroll/resize/window/visualViewport，直到组件卸载。
- 一页多个 Select（例如筛选栏 + 表格行内）会常驻大量选项节点和定位观察器；首屏成本和滚动时的 update 成本都被放大。
- useSelectContent 的 mounted 字段自述“仅兼容”，说明注册表和展示生命周期被耦合在一起。

**修复进展**：

- 传 `items` 时关闭态卸载整个 Portal（`canUnmount`），选项和 autoUpdate 一起释放。
- 无 `items` / `deferItems` 时仍保留选项 DOM 以保住 label 注册，但 `autoUpdate` 改为 `() => ctx.open()`：关闭态停掉祖先/窗口监听，打开时重新挂载并 `update()`，定位器本身也支持 accessor。
- `useSelectContent` 的 `mounted` 兼容字段已删除。

**明确限制**：无 `items` 的初始标签仍依赖选项挂载；要关闭态卸载，传 `items`（`SelectValue` 会从 items 读标签）。不再把根级 label 注册表作为修复项——它会把简单 `Select` 的契约复杂化，收益不抵成本。

### P1-11 merge 默认值被显式 undefined 击穿

**位置（示例）**：

| 组件 | 默认值 | 后果 |
| :--- | :--- | :--- |
| DialogOverlay:8 | dismissOnOverlayClick: true | 包装组件传 undefined 时，点击遮罩不再关闭 |
| DialogContent:9 | showCloseButton: true | 包装组件传 undefined 时，关闭按钮消失 |
| SheetContent:13-16 | side: right, showCloseButton: true | side=undefined 时贴边方向丢失 |
| ComboboxContent:8-11 | side/align/sideOffset | 包装组件透传 undefined 时定位参数丢失 |
| SidebarProvider:15 | defaultOpen: true | 包装组件透传 undefined 时默认关闭 |
| DatePicker showOutsideDays | Calendar 默认 true | 已用 ?? true 修复，是正确范式 |

**问题**：

Solid 2 的 merge 会把显式 undefined 当作覆盖值。内部包装组件如果写 <X side={props.side}>，即使用户没传 side，也会把默认值打掉。这类问题不会报错，只会表现为“默认行为偶尔失效”。

**修复**：

默认值用 accessor 归一：const side = () => props.side ?? "right"；或者在包装边界只展开已定义属性；不要依赖 merge 处理可能为 undefined 的公开 prop。逐组件加“显式 undefined 等于没传”的测试。

### P1-12 Calendar 的焦点/可访问性/性能

**位置**：CalendarMonth.tsx:145-168；useCalendarFocus.ts:44-95；CalendarDay.tsx:70-110。

**问题**：

- 外部 month 变化时 focusedDay 不更新；键盘仍从旧日期移动。tabStopDay 虽然会回退到可见日期，但 handleKeyDown 用的是 focusedDay，二者分叉。
- showOutsideDays=false 只加 invisible class；格子/按钮仍在 DOM/可访问树，且 tabStopDay 可能选中不可见的外月日期。
- ArrowLeft/ArrowRight 不考虑 dir=RTL。
- 每个格子渲染时 new Date() 求 today；42 格 × 每次渲染。
- Previous/Next month、Slide 等 aria-label 硬编码英文。

**修复**：

month 变化时把 focusedDay 收敛到当前网格（优先选中日/月初）；outside 用 hidden/aria-hidden/tabindex=-1 真正移出；RTL 交换左右；today 提升为 prop/记忆化；标签可配置或 Intl。

## 5. P2：组件级与工程级问题

### 5.1 浮层与事件

1. **DrawerContent 丢弃用户 style/onTransitionEnd**：DrawerContent.tsx:63-103 先 {...rest}，再写内部 style 与 onTransitionEnd；rest 未 omit style/onTransitionEnd。用户的自定义过渡/样式静默失效。修复：合并 style，callEventHandler 组合 onTransitionEnd。
2. **菜单 onKeyDown 不检查 defaultPrevented**：ContextMenuPopupSurface.tsx:175-178。用户 preventDefault 后内部仍然处理方向键/Escape。修复：if (!e.defaultPrevented) runtime.onKeyDown(e)。
3. **DialogOverlay/Close 不可取消（已修复）**：Close 走用户先、preventDefault 取消；Overlay 的“点击内部按钮不关闭”仍依赖冒泡 target 判定。
4. **Popover 的 isVisible 死代码**：usePopoverContent.ts:45 返回 isVisible，但 PopoverContent 只用 pos.isPositioned；hide middleware 的 referenceHidden 没有驱动隐藏/Presence。修复：消费 isVisible 或删除。
5. **TooltipArrow 在渲染期 gBCR**：TooltipArrow.tsx:25-40 读取 trigger/floating 的 getBoundingClientRect，resize 后不更新且强制布局。修复：用 positioner 的 arrow 数据/effect 测量，或 CSS 变量。
6. **嵌套浮层选择器重复**：PopoverContent/usePopoverContent.ts:70-80 与 Drawer/Drawer.tsx:109-122 各维护一份 data-slot 列表，新增浮层容易漏。修复：抽 shared floating-layer registry/selector。

### 5.2 表单与输入

1. **Checkbox 丢弃 onChange**：Checkbox.tsx 的 others omit onChange，但类型仍允许；用户传 onChange 永远不会触发。修复：调用 callEventHandler(props.onChange, event) 或从类型移除。
2. **Checkbox aria-labelledby 自引用**：Checkbox.tsx:100-108 在无 aria-label 时把 aria-labelledby 指向隐藏 input；input 没有文本，只有外部 label for 才可能得到名字。建议改成可见控件可命名，或仅在存在 label 关联时输出。
3. **Switch 无默认 id**：Switch.tsx 的 hidden input 用 props.id；没有 id 时 label for 无法关联，aria-labelledby 也不输出。与 Checkbox 的 createUniqueId 默认 id 不一致。
4. **Input 受控拒绝无法复位（已修复）**：onInput/onChange 第二参透传 event，调用方可写回 DOM；内部也会在受控值未变时复位 input.value。
5. **NumberInput 表单值**：NumberInput.tsx:220-235 的 name 在显示文本 input 上；format 非默认时 FormData 提交的是格式化文本。若需要数字语义，应另设 hidden input 或在提交时转换；按钮 aria-label 应可配置。
6. **Textarea 没有受控语义**：Textarea 只是 class 壳；与 Input 的 value/onInput 约定不一致。至少在 docs 标注透传原生 props，或补统一包装。
7. **Slider thumb 名称/属性覆盖**：Slider.tsx:75-86 只把根 aria-label 合成给 thumb；根只给 aria-labelledby 时 thumb 没有名字。SliderThumb.tsx:30-56 的 rest 可覆盖 aria-valuenow/min/max/role/tabindex。修复：显式 omit 这些字段，thumb 从 context 读。
8. **Label 的 for 查找**：Label.tsx:16 用 [aria-labelledby="id"] 查找自定义控件，而不是 [id="id"]；多个控件共享 aria-labelledby 时点错；CSS.escape 依赖浏览器。建议用明确的 control 注册表/Field context。

### 5.3 Select / Combobox

1. **SelectContent 用户 id 覆盖**：SelectContent.tsx:283-310，见 P1-03。
2. **SelectContent mounted 死字段**：useSelectContent.ts:28-34、137-148；展示层不使用。删除或明确兼容期。
3. **Select 无 ChangeEventDetails**：onOpenChange/onValueChange 仍是裸值；与 Dialog/Drawer/Menu 不一致。Base UI 语义需要 reason/event/cancel。
4. **ComboboxContent class/style**：见 P1-02。
5. **ComboboxList scrollIntoView**：ComboboxList.tsx:26-33 用 option.scrollIntoView({block:"nearest"})；可能连带滚动页面。Select/TimePicker 已改成容器 scrollTop，Combobox 应统一。
6. **Combobox optionIds/disabledMap 无清理**：Combobox.tsx:112-170 的 Map/store 以 value 为 key，动态数据会累积；disabledMap 注销只写 false 不删 key。改成按注册引用计数或 WeakMap（对象值）/清理。
7. **Combobox 过滤/高亮对对象值**：itemToStringValue 默认 String；对象项需要调用方提供，否则显示 [object Object]；activeToken 以数组引用做 token，父组件每次新数组会让高亮重置。文档需明确。

### 5.4 日期/时间

1. **DatePicker Intl**：DatePicker.tsx:16-23 每次 displayText 新建 Intl.DateTimeFormat；按 locale 缓存。
2. **TimePicker baseDate**：TimePicker.context.ts:60-61 以创建时刻为基准；长期挂载后“今天”过时。用当前日期/受控 value 派生。
3. **TimePicker 标签**：time-picker.utils.ts:35-50 每次 getUnitLabel 新建 Intl.DisplayNames；缓存 formatter/displayNames。
4. **TimePicker 类型面**：clear/input reason、Option.disabled 等 API 是否真正产生需核对；不产生就删除。
5. **Calendar/DatePicker 英文标签**：Previous month/Next month/Pick a date 等应可配置。

### 5.5 展示/结构

1. **ScrollArea viewport 不可聚焦（已修复）**：viewport 现在是 `role="region"` + `tabindex=0`，键盘可直接滚动区域。
2. **ScrollBar 死三元（已修复）**：aria-hidden 直接由 scrollable 派生。
3. **Progress data-progressing 字符串**：Progress/Indicator/Track 输出 "true"/"false"；如果样式用 [data-progressing] 选择器会同时命中。改 presence（true 输出 ""，false 省略）或明确文档。
4. **Collapsible 无动画**：见 P1-08。
5. **Field 无 ARIA**：见 P1-06。
6. **Popover isVisible 死代码**：见 5.1。
7. **SidebarProvider cookie**：SidebarProvider.tsx:43 直接写 document.cookie，缺少 SameSite/Secure；如果只是 UI 偏好，建议用 storage 或允许关闭。
8. **SidebarTrigger 不可取消**：SidebarTrigger.tsx:19-24，见 P1-05。

### 5.6 性能/维护性

1. **长函数**：createAnchoring 447 行、Combobox 315 行、SelectContent 307 行、useMessageScrollerEngine 238 行、NumberInput 201 行、TooltipContent 172 行、CalendarMonth 167 行。均有明确的“状态机 + DOM 测量 + 渲染”混合，建议按纯函数/命令/展示拆分。
2. **MessageScroller 热路径**：仍有多趟布局读取、rAF 调度分散；useMessageScrollerEngine 的 optionDeps 每次 prop 变化都重建 MutationObserver/ResizeObserver/监听器。建议把订阅 effect 与配置 effect 分离。
3. **Select 关闭态常驻**：见 P1-10。
4. **Image 过度移植（已收敛）**：legacy `layout` / `objectFit` / `objectPosition` / `lazyBoundary` / `lazyRoot` 已删除，`Image.layout.ts` 只保留 config 规范化；剩余 dev-checks 约 380 行与 LCP 面仍偏重，后续可继续拆 dev/loader。
5. **Resizable queueMicrotask/registryVersion**：resizable.lifecycle.ts:75-80 与 useResizablePanelGroup.ts:40 仍用微任务模拟初始化、版本号手工失效；可用父级 onSettled + memo 注册表替代（需先验证子先父后顺序）。
6. **RadioGroup Map 顺序（已修复）**：itemElements 仍是注册表，但 tabStop 现在按 DOM 顺序排序；MutationObserver 监听子节点重排，重排后唯一 Tab 停靠点跟随 DOM。
7. **Questionnaire 手写 bound handler**：QuestionnaireNavigation.tsx:70-76 只处理数组/函数，漏 Solid 的对象 bound handler；统一 callEventHandler。
8. **大量硬编码标签**：见 P2-05。

## 6. 组件矩阵（60 个）

评分是“Solid 2 原生度 + 当前契约质量”的综合估计，5 最好；只列仍然成立的主要问题，不重复已修复项。

| 组件 | 评分 | 主要问题 | 优先动作 |
| :--- | :---: | :--- | :--- |
| accordion | 3.5 | Trigger props 落 h3 / nativeButton 未用；onOpenChange 无 details；Content id 可被覆盖 | 修 Trigger 属性目标；补 details |
| alert | 4 | 基本无；直接 spread | 保持 |
| alert-dialog | 3 | 继承 Dialog 的 id/default；Action/Cancel 事件顺序已修复；无 DESIGN | 随 Dialog 修 |
| aspect-ratio | 4.5 | 无 | 保持 |
| attachment | 4 | Trigger 的 component 在创建期读取；其余为样式组合 | 改 dynamic 响应式 |
| avatar | 4 | 两个布尔信号镜像 img 状态；首帧可能重影 | 合并状态机 |
| badge | 5 | 无 | 保持 |
| breadcrumb | 5 | 无 | 保持 |
| bubble | 4.5 | 无 | 保持 |
| button | 4.5 | 已去掉默认 id 与重复 sr-only 文本；dev warn 仍在 children compute | 保持 |
| button-group | 4.5 | 无 | 保持 |
| calendar | 2.5 | 焦点陈旧、outside 不可见仍可聚焦、RTL、today new Date、英文标签 | 见 P1-12 |
| card | 4 | merge 默认值可被 undefined 击穿 | accessor 归一 |
| carousel | 3.5 | 英文标签；触摸/自动播放基本可用 | i18n |
| checkbox | 3 | default 可被父改；onChange 丢弃；自引用 labelledby | 见 P1-01/P2-02 |
| collapsible | 2.5 | keepMounted 泄漏、无动画、事件顺序 | 见 P1-08 |
| combobox | 2.5 | content class/style 覆盖；list scrollIntoView；Map 泄漏；default | 见 P1-02/5.3 |
| context-menu | 3 | item id 覆盖；onKeyDown / item onClick 已走 callEventHandler；Trigger 的 onContextMenu/onKeyDown 可 preventDefault；选择器重复；default | 见 P1-03/5.1 |
| data-table | 2.5 | 页码导航；columns 非响应式；无受控切片 | 见 P1-09 |
| date-picker | 3 | Intl 每次新建；英文 placeholder；default | 见 P2-04 |
| dialog | 3 | id 覆盖；default；overlay/close 不可取消；多余额外 span | 见 P1-03/05 |
| drawer | 3 | style/onTransitionEnd 已修复；Close/Trigger 支持 preventDefault 并透传事件；Trigger 打开时把点击事件写入 ChangeEventDetails，卸载只清自己的注册；SSR 需回归 | 见 5.1 |
| dropdown-menu | 3 | item id；item onClick 已走 callEventHandler；finalFocus effect；与 ContextMenu 重复 | 统一菜单根 |
| empty | 4.5 | 无 | 保持 |
| field | 2 | 无 ARIA 关联；只是样式壳 | 见 P1-06 |
| hover-card | 3.5 | content id 覆盖；default；无 group 抑制 | 见 P1-03 |
| image | 2.5 | 过度移植；ref 内 handleLoading；legacy props 已移除 | 拆 dev/loader |
| input | 3.5 | 受控拒绝无法复位；defaultValue effect | 见 5.2 |
| input-group | 3.5 | Addon 用 querySelector 聚焦；样式组合复杂 | ref/context |
| item | 4.5 | 无 | 保持 |
| kbd | 5 | 无 | 保持 |
| label | 3 | for 查找 aria-labelledby；全局 query | 用 Field/control 注册表 |
| marker | 4.5 | 无 | 保持 |
| message | 4.5 | 无 | 保持 |
| message-scroller | 2.5 | 447 行锚定函数；热路径布局；订阅重建 | 见 5.6 |
| number-input | 2.5 | name 提交格式化文本；英文按钮标签；default | 见 5.2 |
| pagination | 4 | 英文 aria-label | i18n |
| popover | 3 | id 覆盖；isVisible 死；modal 焦点 | 见 5.1/P1-03 |
| progress | 4 | 越界 value 已夹到 0–100；data-progressing 已改 presence；无 indeterminate | 后续可补 indeterminate |
| questionnaire | 3 | 手写 bound handler；注册表/焦点需回归 | 统一 callEventHandler |
| radio-group | 3 | Map 顺序已修复；default 快照；tabStop | 见 5.6 |
| resizable | 3.5 | queueMicrotask/registryVersion；拖拽基本可用 | 见 5.6 |
| scroll-area | 3.5 | viewport 已可聚焦（role=region + tabindex=0），ScrollBar 死三元已清理；双轴 metrics 待回归 | 见 5.5 |
| scroll-arrows | 5 | 无 | 保持 |
| select | 2 | 无 activedescendant；item tabindex；item onClick 可 preventDefault；常驻挂载；id 覆盖；无 details | 见 P1-04/10 |
| separator | 5 | 无 | 保持 |
| sheet | 3 | 继承 Dialog；Close 事件顺序已修复；side/showCloseButton 默认被 undefined 击穿 | 见 P1-11 |
| sidebar | 3 | cookie；trigger 不可取消；isMobile 已修 | 见 5.5 |
| skeleton | 5 | 无 | 保持 |
| slider | 3 | thumb 名称缺失/属性覆盖；Array.from；values 分配 | 见 5.2 |
| spinner | 5 | 无 | 保持 |
| switch | 2.5 | default 被父改；无默认 id；hidden input 协议 | 见 P1-01/5.2 |
| table | 4.5 | 无 | 保持 |
| tabs | 3 | id 覆盖；onClick 顺序；注册表数组；content children 已渲染，content id 仍为快照 | 见 P1-03/05 |
| textarea | 4 | 受控复位已补齐（在批次后用 effect 比对，避免误判）；onValueChange 带事件 | 保持 |
| time-picker | 3 | baseDate 已改为本次交互时刻；Intl.DisplayNames 已缓存；类型面大于实现 | 见 5.4 |
| toast | 3 | dir 快照；英文标签；action onClick 已走 callEventHandler；状态机基本可用 | 见 P2-05 |
| toggle | 4 | default 可被父改；其余正确 | 见 P1-01 |
| toggle-group | 4 | default 快照；注册数组；其余正确 | 优化注册表 |
| tooltip | 3 | id 覆盖；arrow gBCR；default | 见 P1-03/5.1 |

## 7. 与 shadcn / Base UI 的功能对齐

### 7.1 缺失组件

当前 60 个组件目录覆盖了 shadcn 的结构型组件与 AI 组件，但以下高价值组件仍缺失：

| 缺失 | 重要性 | 说明 |
| :--- | :---: | :--- |
| Command | 高 | Cmd+K 命令面板；Combobox 不能替代分组/命令/快捷键语义 |
| Menubar | 中高 | 桌面菜单栏，可复用 ContextMenu/DropdownMenu 的键盘/焦点 |
| NavigationMenu | 中 | 站点主导航、hover 展开、viewport 动画 |
| Chart | 中 | 图表容器/legend/tooltip 语义；不属于 Base UI 核心 |
| InputOTP | 中 | 一次性验证码输入 |
| NativeSelect | 中 | 原生 select 样式封装；当前只有自定义 Select |
| CheckboxGroup / Fieldset | 中 | 多选组语义；Field 家族目前只有布局 |
| Autocomplete / OTPField | 中 | Base UI 新组件，与 Combobox/Input 有复用 |
| Meter / Toolbar | 低 | 可与 Progress/ButtonGroup 共享语义 |
| Direction | 低 | RTL Provider；当前靠分散的 dir prop |

### 7.2 已有组件的功能语义缺口

- Field：无 label/description/error 关联（P1-06）。
- Calendar：APG 键盘/RTL/outside 处理不完整（P1-12）。
- Collapsible：无 data-state/动画（P1-08）。
- Progress：无 indeterminate/data-complete。
- Select：无 activedescendant、关闭态常驻（P1-04/10）。
- Combobox：content class/style、列表滚动（P1-02/5.3）。
- DataTable：无受控 state 切片、columns 非响应式（P1-09）。
- DatePicker/TimePicker：month/baseDate、Intl、标签（P2-04）。
- Toast：同 id 复活/暂停源已修，但 dir/标签仍缺。
- Image：next/image 移植面过宽，SSR preload 依赖 useHead 但整体 SSR 未发布。

### 7.3 API 面收敛（复刻功能，不完整移植 API）

以下内容应删除或标 deprecated：

- SelectContent 的 placement 兼容别名、mounted 返回字段。
- Toast 的 theme/richColors 旧兼容项（若已有 variant）。
- ~~Image 的 legacy layout/objectFit/objectPosition/lazyBoundary/lazyRoot 等不承诺的 next/image 面。~~ 已删除。
- Popover 的 isVisible 未消费字段。
- Tooltip/HoverCard 的重复类型/无行为字段。
- 手写 allowPropagation 类 no-op API（当前已移除，保持）。

### 7.4 应摒弃的上游/历史低质量模式

- 用 animationend + 硬编码 200/300ms 的 Presence 分散在各组件（已部分收敛，仍需统一与 reduced-motion）。
- 在 document 捕获阶段 stopPropagation（Popover/Select 已修，继续保持“只关闭不阻断”）。
- ref 回调里用 signal+effect 猜卸载（createRefEffect 可保留为兼容，但新代码优先 ref 指令工厂/onSettled）。
- 手写 roving/registry + 每个 item effect（Select/Combobox/RadioGroup/ToggleGroup/Tabs 仍不同程度存在）。
- 用 queueMicrotask 模拟挂载后初始化（Resizable/Questionnaire）。
- 用 effect 回写派生状态（Tabs/Combobox/data-table 已部分修，仍有 finalFocus 等）。
- 硬编码英文 aria-label/placeholder：不属于上游问题，是本仓库的 i18n 债务。

## 8. 测试、工具与文档

### 8.1 测试质量问题

| 问题 | 证据 | 影响 |
| :--- | :--- | :--- |
| flush 仪式化 | 10,249 次 flush( / 459 文件；148 次 await Promise.resolve() | 测试与微任务时序强耦合；实现改一拍就大面积红/绿 |
| 断言当前实现而非用户结果 | Switch default 重派生测试；CollapsibleTrigger 顺序测试；Combobox class 只断言存在 | 错误语义被固化成契约 |
| SSR/hydration 缺位 | check-ssr/check-hydration 被注释为暂缓；0 个真实 hydrate 测试 | SSR 回归无保护 |
| 浏览器布局缺位 | jsdom；Scroll/Resize/positioner 只做 mock | 拖拽、滚动、动画、RTL 的真实行为未覆盖 |
| 精确门禁范围 | check:branches 只扫 src/；positioner 不在内 | positioner 的 effect/测量回归可能漏 |
| 机械守卫弱 | check-solid-apis 7 条逐行正则 | 无法拦截 memo-omit、默认值派生、spread 覆盖、id 覆盖、SSR document |

### 8.2 配置/文档漂移

- vitest.config.ts 注释仍写“当前 5051/5404 = 93.46%”，实测 branches 98.21%；阈值注释过期。
- SOLID2_MIGRATION.md 仍写“迁移已完成，待合并”；classList 章节同时存在“保留公开 prop”和“已移除”两种说法。
- 旧 AUDIT_REPORT.md 中 P1-4 之后的很多条目已在后续批次修复，但正文仍保留旧结论；旧 SOLID2_AUDIT_REPORT.md 的 158 批修复记录与当前代码混杂。
- docs/architecture.md 的 SSR 暂缓说明是准确的，但 README/组件 DESIGN 中仍有“SSR 友好”的模糊措辞，应统一。
- E2E_EXAMPLE_AUDIT.md 是 2026-12-02 的生成物，保留为当时快照，不作为当前结论。

## 9. 修复路线

### 批次 0：契约回归（最高收益，1–2 天）

1. 默认值快照化（P1-01），同步修 Switch 测试。
2. ComboboxContent class/style/id/children 拆分（P1-02）。
3. 内部 id 优先 + ARIA 关联测试（P1-03）。
4. 事件顺序统一（P1-05），先补失败用例。
5. Collapsible keepMounted/顺序（P1-08）。

### 批次 1：无障碍与选择组件（3–5 天）

1. Select activedescendant/option id/tabindex（P1-04）。
2. Field context/ARIA 聚合（P1-06）。
3. AccordionTrigger 属性目标（P1-07）。
4. Calendar focus/RTL/outside（P1-12）。
5. ScrollArea/Slider/Checkbox/Switch 的 P2 可访问性。

### 批次 2：生命周期与性能（1 周）

1. Select 关闭态卸载/注册表解耦（P1-10）。
2. DataTable 页码导航（P1-09）。
3. MessageScroller 长函数/订阅拆分（P2-06）。
4. Drawer/Popover/ContextMenu 事件与 style 合并（P2-01）。
5. Resizable/RadioGroup 注册表优化（5.6）。

### 批次 3：发布范围（按产品决策）

1. 明确 CSR-only 或恢复 SSR；若恢复：dist/server + node exports + 全组件 SSR + hydration 门禁。
2. Toaster dir 等首帧差异用 isHydrating/onSettled 修正。
3. 把 check-ssr/check-hydration 重新接入 check:build。

### 批次 4：API/i18n/覆盖（持续）

1. 删除 Select mounted/placement、Popover isVisible。（Image legacy props 已删除）
2. 标签 i18n：统一 labels 配置或 locale 字典。
3. 按 §7.1 逐步补 Command/Menubar/NavigationMenu 等。
4. 机械守卫升级为 AST 规则：默认值派生、spread 覆盖、id 覆盖、SSR document、长函数。

## 10. 验证建议

每个修复批次至少跑：

    bunx tsc --noEmit
    bunx tsc -p packages/positioner/tsconfig.json --noEmit
    bun run check:branches
    bun run build && bun run check:build
    bun run test:coverage

新增测试必须覆盖“用户可观察结果”，而不是实现顺序；至少补：

- default 变化不覆盖用户状态；
- 用户 class 与内置 class 同时存在；
- 用户 id 后 aria-* 仍指向实际节点；
- 用户 preventDefault 阻止内部行为；
- Select 打开后 aria-activedescendant 正确；
- Calendar 外部 month 变化后的键盘起点；
- DataTable 过滤后页码导航；
- Collapsible keepMounted 不泄漏；
- SSR/hydration 矩阵（恢复后）。

## 11. 旧审查报告清理记录

本次清理原则：只保留当前仍成立的问题；已修复项、重复项、过期计数从当前报告移除。

| 文件 | 处理 |
| :--- | :--- |
| AUDIT_REPORT.md | 旧版 2026-11-24 报告（76 批修复记录 + P0/P1/P2 清单）已被本报告替换。旧文中 P0-1、P1-1/2/3/7/8/9/10/11/12/13/14/15/17 等已在后续批次修复，不再作为当前问题；P1-16 的 SSR 发布面仍未闭合（见 P0-01）；旧计数 5,044 tests/93.29% branches 已过期。 |
| SOLID2_AUDIT_REPORT.md | 旧版 2026-11-30 报告（158 批修复记录）已归档为简短历史说明，不再保留已修复的 P0/P1 明细与过期计数；当前结论以本报告为准。 |
| SOLID2_MIGRATION.md | 迁移状态从“已完成，待合并”校正为“已完成并合并”；删除 classList 保留/移除的自相矛盾；保留 SSR 暂缓说明。 |
| SOLID2_FOLLOWUPS.md | 仍作为 signal/store 选型后续计划保留；本次 P1-01 的默认值快照问题不属于该计划，单独立项。 |
| E2E_EXAMPLE_AUDIT.md | 保留为 2026-12-02 的浏览器快照，不并入当前结论。 |
| vitest.config.ts 注释 | 把过期的 93.46% 说明改为当前实测 98.33%，并注明阈值是粗筛。 |

### 11.1 旧报告中已失效、本次不再重复的条目（摘要）

- positioner 构建覆盖根 dist、菜单 Tab 被吞、Checkbox 键盘/aria、Drawer 嵌套浮层、Dialog/Sheet 退场兜底、Popover 外部点击 stopPropagation、Escape 层栈、ImagePreload SSR 分支、RadioGroup 禁用项、DropdownMenu cancel、Select/Combobox 键盘/分组/chips、Calendar 网格键盘、Resizable 拖拽测量、Toast 滑动/暂停/同 id、Tabs 高亮回写、data-table 页码回写、memo-omit、Context 收敛、ref shim 清理、hydration 脚本用例。
- 这些项已在 2026-11-24 至 12-02 的批次中落地；但 SSR 发布范围（dist/server、node exports、真实 hydration 门禁）仍未闭合，见 P0-01。当前报告只保留仍未闭合的 SSR 发布范围、默认值语义、spread/id/事件契约等。

## 附录 A：本次探针与证据

1. ComboboxContent class/style：

    render(<Combobox defaultOpen><ComboboxInput/><ComboboxContent class="my-content" style={{color:"red"}}>...</ComboboxContent></Combobox>)
    // 输出 CLASS my-content；STYLE color: red
    // 内置 class、relative/width/overflow 均丢失

2. DialogTitle id：

    <Dialog defaultOpen><DialogContent><DialogTitle id="custom-title">T</DialogTitle></DialogContent></Dialog>
    // surface aria-labelledby=cl-0；title id=custom-title；getElementById("cl-0")=null

3. Collapsible keepMounted：

    <Collapsible keepMounted>child</Collapsible>
    // <div data-slot="collapsible" data-open="false" keepmounted="">child</div>

4. Select aria：

    <Select defaultValue="b">...</Select>
    // trigger aria-activedescendant=null
    // options tabindex: a=-1, b=0

5. Switch default 覆盖：

    defaultChecked=true -> click -> false -> setDef(false) -> false -> setDef(true) -> true

6. 门禁：

    bunx tsc --noEmit -> 0
    bun run test:coverage -> 5,674 + 252 passed；99.84/98.21/100/99.98
    bun run build -> 0；check:build -> 0；check:branches -> 0
    node .github/scripts/check-ssr.mjs -> 失败（SSR 暂缓）

## 附录 B：旧报告清理后的有效清单

当前仍有效的 P0/P1 以本报告 §3/§4 为准；旧报告中已标“已修复/已合并”的条目全部移出。若需要历史细节，请查看 Git 历史中的旧版 AUDIT_REPORT.md 与 SOLID2_AUDIT_REPORT.md，不要把历史修复记录当作当前待办。


