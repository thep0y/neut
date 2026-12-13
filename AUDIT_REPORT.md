# @neut/ui 审查报告（2026-12-08）

> 审查对象：/home/thepoy/neut/ui（@neut/ui 0.1.1，60 个已导出组件目录、自研 positioner、hooks、utils、构建与测试）。
> 审查基准：SolidJS 2.0.5 官方迁移指南与 RFC（.tmp/documentation/01–12、MIGRATION.md、.tmp/examples）、已安装的 solid-js / @solidjs/web 运行时、Base UI 与 shadcn/ui 的功能语义。
> 审查方式：本次独立重读源码、重跑门禁、写探针验证；**不以旧 AUDIT_REPORT.md 的结论为依据**。旧报告只作为“曾经怀疑过哪些位置”的线索，每条都重新取证。
> 结论标注：写“确认”的条目有源码/探针/门禁实测；写“高”的条目由确定的代码路径推出、但未做浏览器或 SSR 端到端实测；写“疑似”的条目会说明还缺什么证据。
> 修复进展：本报告是审查时基线；2026-12-08 已按批次开始修复，已修项与剩余项见 §12。

## 0. 结论摘要

### 0.1 总判断

**Solid 2 的 API 迁移已经完成，Solid 2 的语义迁移仍没有完成；当前 main 的质量门禁不是全绿。**

仓库的工程底子仍然好于多数手写组件库：没有 Solid 1 的 splitProps / mergeProps / onMount / classList / Dynamic / solid-js-web 残留；createEffect 基本都是两段式；positioner 分层清楚；60 个组件都有测试；构建和产物形状检查通过。但“组件测试 5,597 条全绿”掩盖了三类问题：

1. **默认路径测试绿、契约路径没测**：用户自定义 id 后的 ARIA、用户 aria-describedby、用户 onPointerDown、受控空值、SSR 首屏、退场动画期间焦点、取消（cancel）后的 DOM 回滚，都没有被覆盖。
2. **状态属性语义混用**：一部分组件用“属性存在 = 状态成立”，另一部分写 data-open="false" / data-active="false"；Tailwind 的 data-open: / data-active: 编译成 [data-open] / [data-active]，后者会让关闭/未激活状态命中状态样式。
3. **门禁本身有漏洞**：check:branches 只看分支起始行，多行三元被误判为 JSX 归因产物；check:docs 失败时零输出；覆盖率白名单引用了一个永远不会运行的 SSR 脚本。因此当前 test:coverage、check:branches、check:docs 都是失败状态。

### 0.2 修复前基线（2026-12-08 实测；修复后见 §12）

| 命令 | 结果 |
| :--- | :--- |
| bunx tsc --noEmit | 通过 |
| bunx tsc -p packages/positioner/tsconfig.json --noEmit | 通过 |
| bunx biome check src tests packages/positioner/src packages/positioner/tests ... | 通过，0 error |
| bun run check:solid2 | 通过（无 Solid 1 遗留 API） |
| bun run test | 470 个文件、5,597 个测试全绿，98.55s |
| bun run test:coverage | **失败**：functions 4529/4531 = 99.95%，低于 100% 阈值；statements 99.82%、branches 98.35%、lines 99.96% |
| bun run check:branches | **失败**：5 条未分类真实缺口（ScrollArrows.tsx:32/37 的 statement+function、ToastIcon.tsx:52 的 branch），另有 1 条 deferred |
| bun run check:docs | **失败**：exit 1，且没有任何诊断输出 |
| bun run build | 通过，dist/index.js 39.71 kB（gzip 7.09 kB） |
| bun run check:build | 通过（单份生产产物，SSR 产物按计划暂缓） |
| bun run check | 未完整执行；其 tsc 与 biome 两部分分别通过 |

补充：coverage 目录中 src/components/image/useImage.ts 是 0 字节文件，被 V8 统计为 0/0，说明目录里有死文件。

### 0.3 最高优先级发现

| ID | 级别 | 域 | 位置 | 问题与后果 |
| :--- | :---: | :--- | :--- | :--- |
| P0-01 | P0 | 门禁 | .github/scripts/check-branches.mjs、check-docs.mjs、vitest.config.ts | test:coverage / check:branches / check:docs 当前均失败；main 不能按 AGENTS 的“提交前必须通过”标准合并 |
| P1-01 | P1 | Field | field/Field/Field.tsx:14-25、FieldLabel.tsx:24、Checkbox.tsx:16-21、Switch.tsx:19-23 | Field 的 label/description/error/invalid 只对 Input/Textarea 生效；Field 内放 Checkbox/Switch 时 label for 指向不存在的 id，控件没有名字、没有 aria-describedby，Field 根也没有 data-invalid |
| P1-02 | P1 | 状态属性 | SidebarMenuSubButton.tsx:29,32、AccordionItem.tsx:34、AccordionTrigger.tsx:60、Collapsible.tsx:37、PaginationLink.tsx:21、Toast.tsx:107 | 用 data-active/data-open="false" 表达关闭/未激活，属性仍然存在；Tailwind 的 data-active: / data-open: 是存在性选择器，未激活的 Sidebar 子菜单按钮会全部显示激活样式 |
| P1-03 | P1 | ARIA / id | SelectTrigger.tsx:75 + SelectContent.tsx:164；DropdownMenuTrigger.tsx:36 + DropdownMenuContent.tsx:65；ContextMenuTrigger.tsx:49 + ContextMenuContent.tsx:63 | 用户给触发器传 id 后，popup 的 aria-labelledby 仍指向内部生成的 triggerId；目标不存在，读屏丢失可访问名称 |
| P1-04 | P1 | 可访问名 | TooltipTrigger.tsx:23-29、HoverCardTrigger.tsx:22-32 | 触发器先展开 rest 再写 aria-describedby，用户的 aria-describedby 被整体丢弃；关闭态还会删除该属性 |
| P1-05 | P1 | Combobox 键盘 | combobox.keyboard.ts:56-59、useComboboxContent.ts:55-64、ComboboxChip.tsx:33 | Escape/Arrow/Enter 只绑在输入框；chips 模式点掉一个 chip 后焦点在移除按钮上，Escape 不会关 Combobox，反而关闭父级 Dialog/Drawer（Combobox 未接入 useEscapeLayer） |
| P1-06 | P1 | Calendar | Calendar.tsx:90-95、Calendar.utils.ts:146-157 | internalMonth 是忽略 prev 的可写派生信号，selected 一变就重算展示月份；range 跨月选终点会跳回起点月，取消选中会跳回今天 |
| P1-07 | P1 | Resizable | ResizableHandle.tsx:19-23,40-64；ResizablePanel.tsx:42-50 | Handle 的 rest 未 omit 指针/键盘处理器，内部处理器写在 spread 之后，用户 onPointerDown/onKeyDown 被静默丢弃；Panel 的 ref 被内部 ref 覆盖 |
| P1-08 | P1 | Image 回调 | image/lib/handle-loading.ts:47-53、Image.types.ts:61-63 | onLoad 每次都被替换成手写 new Event，只有 target、没有 currentTarget；按公开类型访问 event.currentTarget.naturalWidth 会运行期 TypeError |
| P1-09 | P1 | DatePicker 受控空值 | DatePicker.tsx:59-70,82-88 | value 用 Date \| undefined 同时表示受控和非受控；父组件传 value={undefined} 想清空时组件切回非受控并读回旧内部值，清空无效，再次点击已选日期也无法取消 |
| P1-10 | P1 | 门禁分类 | check-branches.mjs:236-240 | 只读分支起始行；Biome 换行后的多行三元被当成“没有分支构造”的 JSX 归因产物放行；至少 TooltipArrow align=end、Switch disabled=false、ComboboxInput aria-invalid=true 等真实分支可零覆盖通过 |
| P1-11 | P1 | ChangeEventDetails | utils/create-change-event-details.ts:14-21、AGENTS.md:231-235 | 公开契约缺 allowPropagation()；从 Base UI 迁移的调用会 TypeError，且组件没有“允许事件继续传播”的表达方式 |

### 0.4 根因

1. **只验证默认路径**：测试大量断言“元素存在 / 属性等于某值 / 当前实现顺序”，没有断言用户 id 后 ARIA 仍指向真实节点、用户 handler 仍被调用、受控空值可清空、取消后 DOM 回滚、SSR 首屏可读。
2. **Solid 2 的派生信号被当作普通初始化**：Calendar 的 month、MessageScroller 的 pendingScroll 都用 createSignal(fn) 却忽略 prev，依赖变化会覆盖命令式写入；这正是 Solid 2 “writable derived signal”与 Solid 1 “派生 memo”最容易混淆的地方。
3. **状态属性没有单一约定**：同一仓库里 data-open 有时是 presence、有时是 "true"/"false"；data-active 在 Tabs 是 presence，在 Sidebar 是 "false"。样式变体默认 presence，导致视觉错误。
4. **生命周期按 open 而不是 show 收尾**：Dialog 的焦点归还绑 open，内容卸载绑 show；Toast 的自动关闭先于 open；Tooltip/HoverCard 的关闭可见性依赖可选动画。三者都是“状态机有两个时间点，却只按一个收尾”。
5. **门禁奖励“能跑”而不是“契约正确”**：check:branches 的文本启发式、check:docs 的静默失败、覆盖率白名单引用死脚本，都会把真实缺口变成绿色。

## 1. 范围、方法与严重度

### 1.1 范围

| 范围 | 规模 |
| :--- | :--- |
| 组件 | 60 个源码目录、约 3.7 万行 |
| 定位引擎 | packages/positioner/src 17 个文件、约 1,675 行 |
| 基础设施 | src/utils 12 个文件、src/hooks 10 个文件、src/types 2 个文件 |
| 测试 | 470 个文件、5,597 条用例 |
| 文档 | docs/ 20+ 份、31 份组件 DESIGN.md、dev 示例 59 页 |
| 构建 | 单份客户端 dist；SSR 明确暂缓 |

### 1.2 方法

1. 对照 .tmp/documentation 的 MIGRATION.md、01–12 与 .tmp/examples，建立本次判据（§2）。
2. 对 src 与 positioner 做静态扫描：createSignal(fn)、createEffect 两段式、默认值、merge/omit、spread 顺序、id/aria、data-* presence、document/window、长函数、重复实现。
3. 逐域阅读 overlay / menu / select / combobox / form / datetime / data / display / feedback / infra，并在 jsdom 下写临时探针验证默认值、label 关联、取消、焦点、SSR 注册表等契约。
4. 独立复跑门禁，记录真实基线；**不把旧报告中的“已修复”当作现状**。
5. 清理旧报告中已失效的修复记录、过期计数和与代码矛盾的结论（§11）。

### 1.3 严重度

- P0：发布门禁必然失败，或生产环境必然崩溃/数据错误。
- P1：公开契约静默失效、非受控/受控语义错误、关键无障碍阻断、系统性性能问题。
- P2：组件级功能缺口、交互/可访问性缺陷、明显维护风险。
- P3：风格、死代码、文档漂移、低风险清理。

## 2. Solid 2 判据与现状

| # | 判据 | 本仓库现状 | 结论 |
| :-: | :--- | :--- | :--- |
| 1 | 导入与 JSX 归属：@solidjs/web；store 从 solid-js | 零残留；check:solid2 通过 | 通过 |
| 2 | createEffect 必须两参数，compute 只读，apply 做副作用并返回 cleanup | 89 个 createEffect 均为两参数；compute 未见写入 | 通过 |
| 3 | 读取滞后于写入，默认微任务批处理 | 实现普遍依赖 flush；测试仍有大量仪式性 flush | 可用但测试耦合 |
| 4 | owned scope 不写信号；ref 回调无 owner | 组件体写入基本为零；createRefEffect 用 ownedWrite 适配 | 基本通过 |
| 5 | 顶层不直接读响应式源 | 多数访问器化；仍有个别 props 顶层读取 | 部分 |
| 6 | onSettled 替代 onMount，可返回 cleanup | 48 处 onSettled；清理普遍 | 通过 |
| 7 | ref 指令工厂/onSettled；mergeRefs 支持数组 | 63 处 createRefEffect；forwardRef 递归数组 | 通过 |
| 8 | 控制流 For/Show/dynamic | For 23 处；无 Index；dynamic 25 处 | 基本通过 |
| 9 | Context 即 Provider；缺失时抛错 | createRequiredContext 已收敛大部分；ToggleGroup/部分组件仍手写 | 部分 |
| 10 | store draft-first；注册表/扇出用 projection | 16 处 createStore；12 处 createProjection | 部分通过（见 P2 性能项） |
| 11 | 派生信号 createSignal(fn) 应尊重 prev | Calendar month、MessageScroller pendingScroll 忽略 prev | **不通过** |
| 12 | 默认值只在初始化时生效 | 多数已快照；Calendar defaultMonth 仍通过派生信号跟随 | 部分不通过 |
| 13 | 用户处理器先执行，preventDefault 跳过内部行为 | 多数正确；ResizableHandle、HoverCardContent onFocusIn、Tooltip aria 属性不一致 | 不一致 |
| 14 | 状态属性用 presence（data-open 仅打开时存在） | Accordion/Collapsible/Sidebar/Pagination 仍写 "false" | **不通过** |
| 15 | SSR 渲染期可推导首屏状态，不依赖 ref/effect 注册 | Tabs/Questionnaire 的 id/active 依赖 onSettled/ref，SSR 首屏为空或全 hidden | 部分（SSR 暂缓） |

## 3. P0：发布门禁

### P0-01 当前三道门禁为红，main 不满足仓库定义的完成标准

**位置**：.github/scripts/check-branches.mjs:236-240；.github/scripts/check-docs.mjs:217-239；vitest.config.ts coverage thresholds。

**实测**：

    $ bun run test:coverage
    ERROR: Coverage for functions (99.95%) does not meet global threshold (100%)
    exit 1

    $ bun run check:branches
    未分类缺口（失败）: 5
    src/components/scroll-arrows/ScrollArrows.tsx:32  [statement] class={cn(props.class, props.upClass)}
    src/components/scroll-arrows/ScrollArrows.tsx:37  [statement] class={cn(props.class, props.downClass)}
    src/components/scroll-arrows/ScrollArrows.tsx:32  [function]
    src/components/scroll-arrows/ScrollArrows.tsx:37  [function]
    src/components/toast/Toast/ToastIcon.tsx:52  [branch] toastIconVariants({ type: props.toast.type ?? "default" })
    exit 1

    $ bun run check:docs
    error: script "check:docs" exited with code 1
    （无任何诊断输出）

**问题**：

- test:coverage 的 functions 已跌破 100%；ScrollArrows 的两条 class 表达式没有函数覆盖。
- check:branches 把这两条 statement/function 判为真实缺口，且 ToastIcon 的 type 默认分支未覆盖。
- check:docs 失败却不打印缺哪个组件：真正原因是 src/components/ 下残留 10 个空目录（autocomplete、checkbox-group、command、direction、input-otp、menubar、meter、native-select、otp-field、toolbar），脚本把它们当成未登记组件，但只 process.exit(1)，不输出列表。
- 旧报告声称“functions 100%、check:branches 零遗漏、门禁全绿”，与当前实测不符；这些数字必须从当前报告和旧报告中移除。

**影响**：按 AGENTS 的合并标准，当前 main 不能通过 CI；PR 会被卡住，或者被迫用“绕过/忽略”处理，进一步降低门禁可信度。

**修复方向**：

1. 先补 ScrollArrows 的 class 函数覆盖（或把 class 计算改成稳定的单一表达式并说明可测性），补 ToastIcon 的 default type 分支。
2. 删除 10 个空目录；check-docs.mjs 在失败分支打印 undocumentedComponents，并只统计含 index.ts 的目录。
3. 把 check:branches 的 branch 分类改为读取完整 loc 区间（见 P1-10），不要让多行三元继续被放行。

**置信度**：确认（命令实测）。

## 4. P1：行为契约与系统性缺陷

### P1-01 Field 聚合只覆盖 Input/Textarea，Checkbox/Switch 脱节且 Field 根缺 data-invalid

**位置**：field/Field/Field.tsx:14-25；Field.context.tsx:36-42；FieldLabel.tsx:24；Checkbox.tsx:16-21；Switch.tsx:19-23；Field.styles.ts:4。

**证据**：

    // FieldLabel
    <Label
      id={id()}
      for={props.for ?? field?.controlId()}
      ...
    />
    // FieldProvider 的 controlId 初值是自己的 createUniqueId()
    const [controlId, setControlId] = createSignal(initialControlId);
    // 只有 Input/Textarea 注册
    createEffect(() => inputId(), (next) => { field?.registerControl(next); });

Checkbox/Switch 各自新建 defaultID，且从不调用 field.registerControl。探针输出：

    <Field><FieldLabel>接受条款</FieldLabel><Checkbox/><FieldError errors={[{message:"必选"}]}/></Field>
    CB label.for= cl-0 input.id= cl-2
    CB span.labelledby= null describedby= null invalid= null
    CB input.labels= 0 label.control= undefined

**问题**：

- 点击 FieldLabel 不触发 Checkbox/Switch（for 指向不存在的 cl-0）。
- 可见的 role=checkbox/switch 元素没有可访问名；Checkbox 的 externalLabelId 来自 input.labels[0]，此时为空。
- FieldError 不会把 aria-describedby/aria-invalid 传给 Checkbox/Switch。
- Field 根从不写 data-invalid，fieldVariants 的 data-[invalid=true]:text-destructive 是死样式。
- 现有测试只覆盖 Input 的 Field ARIA，因此全绿。

**修复方向**：让 Checkbox/Switch/RadioGroupItem/NumberInput 也向 Field 注册 id；把 Input 的 describedBy/invalid 合并逻辑抽成共享 hook；FieldProvider 在 invalid() 为真时给根写 data-invalid="true"。

**置信度**：确认（探针）。

### P1-02 data-* 状态属性用字符串值表达 presence，未激活样式被误命中

**位置**：SidebarMenuSubButton.tsx:29,32；SidebarMenuButton.tsx:37；AccordionItem.tsx:34；AccordionTrigger.tsx:60,82,89；Collapsible.tsx:37；CollapsibleTrigger.tsx:19；PaginationLink.tsx:21；Toast.tsx:107。

**证据**：

    // SidebarMenuSubButton
    data-active={dataBoolean(isActive())}   // false -> "false"，属性仍存在
    class="... data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground ..."

    // Tailwind 编译结果
    .data-active\:bg-sidebar-accent[data-active]{background-color:var(--sidebar-accent)}

    // Accordion
    data-open={dataBoolean(open())}         // 关闭 -> "false"，属性仍存在

**问题**：

- Tailwind 的 data-active: / data-open: 是 presence 选择器（[data-active] / [data-open]），不是值比较。isActive=false 时属性仍存在，所有 SidebarMenuSubButton 都会命中激活底色/前景色；SidebarMenuBadge 的 peer-data-active 也会在未激活时染色。
- Accordion 内部样式用 data-[open=true] 所以自身视觉没错，但对外契约与 Base UI/AGENTS 的 presence 语义冲突；消费方按 data-open: 写样式会得到“所有折叠项都展开”。
- Collapsible/Pagination/Toast 同样把 false 写成存在的属性；Tabs 是对的（selected() ? "" : null），说明仓库内已有正确范式但没有统一。

**修复方向**：状态属性统一为 isActive ? "" : undefined；需要值比较时写 data-[active=true]；Accordion/Collapsible 同时补 data-closed；测试断言选择器结果（或至少断言未激活时属性不存在），不要只断言 data-active="false"。

**置信度**：确认（属性行为 + Tailwind 编译结果）。

### P1-03 自定义触发器 id 后 popup 的 aria-labelledby 指向不存在的节点

**位置**：SelectTrigger.tsx:75、SelectContent.tsx:164；DropdownMenuTrigger.tsx:36、DropdownMenuContent.tsx:65；ContextMenuTrigger.tsx:49、ContextMenuContent.tsx:63。

**证据**：

    id={props.id ?? ctx.triggerId}                 // SelectTrigger
    aria-labelledby={ctx.triggerId}                 // SelectContent
    id={(props as { id?: string }).id ?? ctx.triggerId}
    labelledBy={root.triggerId}

**问题**：ctx.triggerId 是根组件生成的常量。调用方写 <SelectTrigger id="framework"> 后，DOM id 变成 framework，而 listbox/menu 仍引用 select-trigger-…。读屏读不到名称；axe 的 aria-valid-attr-value 会报错。现有测试只断言默认路径。

**修复方向**：三组件统一派生 resolvedTriggerId = () => reference()?.id ?? triggerId，或让 trigger 把最终 id 回写 context；content 一律读 resolved 值。

**置信度**：确认。

### P1-04 Tooltip/HoverCard 触发器丢弃用户的 aria-describedby

**位置**：TooltipTrigger.tsx:23-29；HoverCardTrigger.tsx:22-32。

**证据**：

    <Component
      {...omit(props, "component")}
      aria-describedby={ctx.open() ? ctx.contentId : undefined}
    />

**问题**：spread 在前、内部属性在后。用户已有 aria-describedby（例如表单错误说明）会被整体替换；关闭态还写 undefined 删除该属性。AGENTS 要求“组合而不是互相覆盖”。

**修复方向**：把用户值与内部 contentId 合并成空格分隔的字符串；关闭态只移除内部 id，不删除用户值。

**置信度**：确认。

### P1-05 Combobox 未接入 Escape 层，chips 组合下 Escape 会关闭父级 Dialog

**位置**：combobox.keyboard.ts:56-59；ComboboxContent/useComboboxContent.ts:55-64；ComboboxChip.tsx:33。

**证据**：

    // Escape 只在输入框 onKeyDown 里处理
    } else if (e.key === "Escape" && ctx.open()) {
      e.preventDefault(); ctx.close("escape-key", e);
    }
    // ComboboxContent 只有 outside press，没有 useEscapeLayer

**问题**：文档推荐的多选组合是 ComboboxChips + ComboboxChip；点掉一个 chip 后焦点在移除按钮上，Escape 不再经过输入框。Combobox 不在 useEscapeLayer 栈里，文档级 Escape 由父级 Dialog/Drawer 消费，用户想关下拉却关掉整个对话框。ArrowDown/Enter 同样失效。

**修复方向**：在 ComboboxContent/根接入 useEscapeLayer（enabled: open），chips 组合补 popup 级键盘处理；补“chip 移除后焦点在按钮上”的回归。

**置信度**：确认（代码路径可完整推导；未做浏览器实测）。

### P1-06 Calendar 的展示月份是忽略 prev 的派生信号，选中值变化会覆盖用户翻月

**位置**：Calendar.tsx:90-95；Calendar.utils.ts:146-157。

**证据**：

    const [internalMonth, setInternalMonth] = createSignal<Date>(() =>
      startOfMonth(resolveInitialMonth(props)),
    );
    export function resolveInitialMonth(props): Date {
      return props.month ?? props.defaultMonth ??
        getFirstDate(props.selected ?? props.defaultSelected) ?? new Date();
    }

Solid 2 的 createSignal(fn) 是可写派生信号：依赖变化时会重新执行 fn，忽略 setter 之前写入的 prev。探针：

    受控 single，初始 2026-01-15；点击同一天取消 -> selected=undefined，grid 变成 December 2026
    受控 range，从 December 2026 点 2027-01-20 -> to 写入后 grid 回到 December 2026

**问题**：range 模式跨月选第二个端点后，日历自己跳回起点月，用户看不到刚点的日期；取消选中直接跳今天，正在浏览的月份丢失。react-day-picker 的非受控 month 只在首次由 selected 决定，之后只由用户翻月改变。

**修复方向**：用普通 signal + untrack 初始化；selected 变化只在 single 且没有 defaultMonth 时用 effect 对齐；range/multiple 完全不从 selected 派生月份。补 range 跨月和取消选中的回归。

**置信度**：确认（探针）。

### P1-07 ResizableHandle 静默丢弃用户事件处理器，Panel 覆盖用户 ref

**位置**：ResizableHandle.tsx:19-23,40-64；ResizablePanel.tsx:42-50。

**证据**：

    const rest = omit(merged, "class","id","disabled","withHandle","onDragging","children");
    <div {...rest} ... onPointerDown={handlers.onPointerDown} onKeyDown={handlers.onKeyDown} />

    <div {...rest} id={merged.id} ref={createRefEffect(register)} ... />

**问题**：rest 未 omit onPointerDown/onPointerMove/onPointerUp/onPointerCancel/onLostPointerCapture/onKeyDown，内部处理器写在 spread 之后，用户处理器被静默替换。ResizablePanel 的 ref 同样被内部 ref 覆盖，用户拿不到面板元素。探针确认用户 pointerdown/keydown 回调计数为 0。

**修复方向**：把这些事件加入 omit，用 callEventHandler(user, e) + if (!e.defaultPrevented) 组合；ref 用 mergeRefs 合并。

**置信度**：确认（探针）。

### P1-08 Image 的 onLoad 伪造事件缺少 currentTarget，公开类型与运行期不符

**位置**：image/lib/handle-loading.ts:47-53；Image.types.ts:61-63；ImageElement.tsx:117-128。

**证据**：

    if (onLoad) {
      const event = new Event("load");
      Object.defineProperty(event, "target", { writable: false, value: img });
      onLoad(event as Event & { currentTarget: HTMLImageElement; target: Element });
    }

    export type OnLoad = (event: Event & { currentTarget: HTMLImageElement; target: Element }) => void;

**问题**：原生 onLoad 路径也被改写成调用 handleLoading，因此每次加载都把合成事件交给用户；该事件没有 currentTarget（DOM 规范为 null），按类型写 event.currentTarget.naturalWidth 会 TypeError。

**修复方向**：handleLoading 接收真实事件或 img；cached 路径另设语义；若保留合成事件，至少 defineProperty currentTarget = img。

**置信度**：确认。

### P1-09 DatePicker 无法用 value={undefined} 表达“受控且为空”

**位置**：DatePicker.tsx:59-70,82-88。

**证据**：

    const [internalValue, setInternalValue] = createSignal<Date | undefined>(props.defaultValue);
    const value = createMemo(() => props.value !== undefined ? props.value : internalValue());
    const setValue = (date) => {
      if (props.value === undefined) setInternalValue(date);
      props.onValueChange?.(date);
    };

**问题**：value 初始 undefined 时组件是非受控，用户一选就写入 internalValue；父组件随后把它置回 undefined 想清空，组件切回非受控并读回旧 internalValue，清空无效、显示与 state 分叉。再次点击已选日期取消选中（nextSingle 返回 undefined）在受控用法下也不生效。Base UI 用 null 表示受控空值，undefined 表示非受控。

**修复方向**：DatePickerProps.value 改 Date | null，null 表示受控空值；onValueChange 同步回 Date | null；非受控分支不要再在“受控初值 undefined”时写内部值。

**置信度**：确认（探针）。

### P1-10 check:branches 把多行三元误判为 JSX 归因产物

**位置**：check-branches.mjs:236-240；示例 TooltipArrow.tsx:38、Switch.tsx:99-105、ComboboxInput.tsx:78-87、SliderControl.tsx:26-32。

**证据**：

    if (kind === "branch" && !BRANCH_CONSTRUCT.test(src)) {
      artifacts.push({ ...entry, reason: "JSX 归因产物（该行没有分支构造）" });
      return;
    }

它只读 branch.loc.start.line 那一行。Biome 把三元拆成多行时，起始行只有 align() === "start"，? 在下一行。实测同一份 coverage-final.json 的 counts：

    TooltipArrow.tsx:38   [2,0]   align()==="end" 从未执行
    Switch.tsx:102        [12,0]  disabled={false} 的 false 分支从未执行
    ComboboxInput.tsx:79  [0,267] aria-invalid={true} 分支从未执行
    SliderControl.tsx:27  [0,58]  data-disabled 的 undefined 分支从未执行

**问题**：门禁宣称“真实源码构造零遗漏”，实际对最容易被写错的状态分支系统性失效；public API 的 align=end、disabled=false、aria-invalid=true 可以完全无测试而 CI 全绿。

**修复方向**：分类时读取 branchMap[id].locations 的完整区间（start.line 到 end.line），或读取所在表达式的完整文本；只对区间完全位于 ref={...} 内的 cond-expr 放行；补上述 5 个分支的用例。

**置信度**：确认（覆盖率数据复算）。

### P1-11 ChangeEventDetails 缺 allowPropagation()

**位置**：utils/create-change-event-details.ts:14-21；AGENTS.md:231-235。

**证据**：

    export interface ChangeEventDetails<R extends string = string> {
      reason: R;
      event: Event | undefined;
      trigger: Element | undefined;
      cancel: () => void;
      readonly isCanceled: boolean;
    }

**问题**：AGENTS 明确把 allowPropagation() 列为对齐 Base UI 的事件详情字段；实现和文档都没有。从 Base UI 迁移的调用会 TypeError；组件内部也没有“允许事件继续传播”的表达方式。现有测试只验证 cancel/isCanceled，把不完整契约固化。

**修复方向**：增加 allowPropagation()（及 isPropagationAllowed getter）；所有 preventDefault/stopPropagation 前查询；同步 docs/architecture.md 与 docs/utils.md，无法实现时明确写差异。

**置信度**：确认。

### P1-12 Calendar 默认 dir 固定为 ltr，祖先 RTL 时左右键反向

**位置**：CalendarMonth.tsx:137；Calendar.tsx:150；useCalendarFocus.ts:50-57。

**证据**：

    dir: () => props.dir ?? "ltr",   // CalendarMonth 传给 focus
    <div data-slot="calendar" ... dir={merged.dir} {...rest}>  // 未传时继承文档方向

**问题**：<html dir="rtl"> 且未给 Calendar 传 dir 时，根 div 视觉上是 RTL，但焦点引擎认为 LTR，ArrowRight 往左走。测试全部显式传 dir="rtl"/"auto"，默认路径没覆盖。ToggleGroup 的 roving 是“未指定时读 computed direction”，同一仓库两套策略。

**修复方向**：CalendarMonth 的 dir 默认值去掉，交给 useCalendarFocus 走 computed 分支；补“文档 dir=rtl、不传 dir prop”的键盘用例。

**置信度**：确认。

## 5. P2：组件级与工程级问题

### 5.1 浮层与选择组件

#### P2-01 Select 的 onValueChange/onOpenChange 没有 ChangeEventDetails

位置：Select.types.ts:22,26；Select.tsx:52-55,72-75。

现状：Select 只回调裸值；Combobox/RadioGroup/ToggleGroup/Slider/NumberInput 都是 (value, details)。docs/components/combobox.md:79 已把差异写成文档。JS 调用方写 (v, d) => d.cancel() 会拿到 undefined 并抛错；受控方无法拒绝“选中即关闭”。

修复：补 SelectValueChangeReason/SelectOpenChangeReason 与共享 ChangeEventDetails；setValue/setOpen 先回调、isCanceled 后落状态；selectValue 被取消时不要关闭面板。

#### P2-02 Select 无 items 时关闭态永久挂载整棵选项树

位置：SelectContent.tsx:113-133；Select.tsx:125-133,212-218。

现状：canUnmount = hasProvidedItems && !deferItems；不传 items 时 Show 条件恒真，200 项年份下拉在关闭状态也常驻 200 个 option、useSelectItem 注册与投影叶子。注释理由是 SelectValue 需要 label，但 labelOf 已优先读 labelCache，unregisterItem 并不删缓存，论据已部分失效。

修复：把“已选 label”与“必须挂载选项”解耦；关闭即卸载 Portal，保留 deferItems 预热语义；默认值场景要求父级提供 items。

#### P2-03 ComboboxContent 的 data-side/data-align 用请求值，且从不写 data-open/data-closed

位置：ComboboxContent.tsx:30,44-45,47。

现状：data-side={local().side} 写的是请求方向；flip() 翻到上方后属性仍是 bottom，slide class 与 transform-origin 全反向。Show 关闭即卸载，class 里的 data-open/data-closed 从未被写入，动画类是死代码。Select/Popover/菜单都用最终 placement + animationState。

修复：data-side/data-align 从 pos.placement() 派生；引入 animationState + usePresence，写 data-open/data-closed。

#### P2-04 ComboboxClear 忽略 setValue 的 cancel 返回值，清空路径状态不一致

位置：ComboboxClear.tsx:19-24；ComboboxChip.tsx:33；Combobox.tsx:72-94。

现状：setValue 返回 false 表示调用方 cancel() 否决（useComboboxValue.ts:63），Clear 仍继续清输入、关面板，出现“值没变、输入被清空、面板关了”。Chip 移除直接调 selectItem(value) 没有 reason 参数，永远上报 item-press；多选点 chip 的 X 还会清空正在输入的过滤词。

修复：Clear 检查返回值；selectItem 增加 reason 参数（chip-remove），Chip 传入；输入清空只在选中新项分支执行。

#### P2-05 HoverCardContent 丢弃用户 onFocusIn

位置：HoverCardContent.tsx:16-29,47-59。

现状：omit 列表没有 onFocusIn，内部 onFocusIn={() => ctx.keepOpen()} 写在 spread 之后，用户处理器被替换。TooltipContent 会 omit 并组合 onMouseEnter/onMouseLeave；PopoverContent 用 callEventHandler 组合 onKeyDown。

修复：omit 补 onFocusIn，内部用 callEventHandler 组合；rest 挪到内部属性之后。

#### P2-06 Tooltip/HoverCard 关闭后的可见性依赖可选 CSS 动画

位置：TooltipContent.tsx:73-77；useTooltipContent.ts:104-109；HoverCardContent.tsx:41-45；useHoverCardContent.ts:65-69。

现状：外层 opacity 只看 pos.isPositioned()，关闭完全依赖内层 data-state=closed 的 animate-out；消费方没装/没生成动画工具类或 animation:none 时，关闭后浮层保持可见且可交互，直到 300ms 兜底卸载。Popover 外层 opacity 绑 isVisible，菜单用 skipWhenNoAnimation:true，三套策略不一致。

修复：外层 opacity/pointer-events 绑 isVisible()；Tooltip/HoverCard/Popover 统一 skipWhenNoAnimation:true。

#### P2-07 DialogOverlay 是公开零件但没有 open/show 门禁

位置：DialogOverlay.tsx:15-35；DialogSurface.tsx:58-71；DialogContent.tsx:14-27。

现状：DialogContent 已内建一个遮罩并再渲染 DialogOverlay；DialogOverlay 自身不受 show/open 约束。按经典 shadcn 组合手动写 <DialogOverlay/> + <DialogContent/> 会得到两个遮罩，其中一个在关闭后仍留在 DOM（fixed inset-0、默认 pointer-events），整页不可点。

修复：给 DialogOverlay 包 Show when={show()} 并去掉 DialogContent 的重复渲染；或把 DialogOverlay/Portal 从公开出口降级并更新文档。

#### P2-08 useFocusTrap 可聚焦集合不判真实可见性，且漏 contenteditable/iframe/media

位置：useFocusTrap.ts:4-11,42-46,82-98。

现状：只查元素自身 hidden 和 aria-hidden，不查祖先 display:none/visibility:hidden/inert；选择器漏 contenteditable、iframe、audio[controls]、video[controls]、summary。first/last 可能落在不可聚焦节点，focus() 失败且 Tab 已 preventDefault，焦点卡死。

修复：过滤用 getClientRects().length 与 computed visibility，排除 closest("[inert]")；选择器补齐；抽成共享函数供 Dialog/Drawer/菜单复用。

#### P2-09 Dialog 在 open=false 时立即归还焦点，但 surface 因 Presence 仍挂载

位置：useFocusTrap.ts:56-68；Dialog.tsx:30-34；DialogSurface.tsx:29。

现状：焦点陷阱 cleanup 绑 open，surface 卸载绑 show（animationend 或 300ms）。关闭时焦点立刻回 trigger，而 role=dialog aria-modal=true 的 surface 仍可见；退场期间键盘可 Tab 出模态框，aria-modal 与焦点边界矛盾。previousFocus 在内容插入后读取，autofocus 控件会被误记为打开前焦点。

修复：焦点陷阱生命周期改用 show() && open()，或在 surface 真正卸载时 onCleanup 归还；打开前焦点在 trigger 动作时记录；归还前检查不在 surface 内且 isConnected。

#### P2-10 子菜单悬停打开定时器不受根菜单关闭约束

位置：context-menu.items.ts:161-176,215-225；ContextMenuSub.tsx:96-108,123-132。

现状：openSubmenu 只检查 disabled 与自身 open，不检查 root.open。用户 100ms 内“悬停 SubTrigger → Esc/点外部关根菜单”，定时器随后执行 highlight/openPopup/setOpen(true)，触发一次 onOpenChange(true) 并写脏 parentPopup.openPopupState；下次打开根菜单时子菜单已展开。

修复：createEffect 监听 root.open，关闭时 clearOpenTimer；openSubmenu 首行加 if (!root.open()) return。

#### P2-11 Select/Combobox 的选项 id 与 label 缓存只增不减

位置：Select.tsx:110-123、optionIds Map；labelCache Map；Combobox/useComboboxOptions.ts 的 optionIds/optionRefs。

现状：卸载只 releaseOptionId（Combobox）或 unregisterItem（Select），Select 的 optionIds/labelCache 不清理；动态数据/长会话会持续增长。SelectItem 的 optionId 在 trigger 渲染时也可能创建新 id。

修复：把 option id 与 item 生命周期绑定（注册/注销引用计数）；labelCache 改为按当前 items/受控值保留，或限制容量。

### 5.2 表单、日期与交互

#### P2-12 Calendar 的网格结构不合规，选中语义重复

位置：CalendarMonth.tsx:197-211；CalendarDay.tsx:77-99。

现状：role=grid 的直接子节点没有 role=row，星期表头没有 columnheader；屏幕阅读器的表格导航失效。选中同时写在 gridcell 的 aria-selected 和 button 的 aria-pressed，双份播报。

修复：表头加 role=row/columnheader，或整块改 table role=grid；选中语义二选一。

#### P2-13 Calendar 把 today/previousMonthLabel/nextMonthLabel 漏到 DOM

位置：Calendar.tsx:46-69。

现状：omit 列表没有这三个 prop，rest 展开到根 div；探针输出 today="Thu Jan 01 2026 …"、previousmonthlabel="上一月"、nextmonthlabel。SSR 会进入首屏字节流，属性体积与快照噪声都增加。

修复：omit 补三个 key；加“根节点只允许 data-*/aria-*/class/style”的回归断言。

#### P2-14 Calendar 跨月键盘的 pending 在受控 month 被拒时不清空

位置：useCalendarFocus.ts:75-94。

现状：moveAcrossMonth 设置 pending 后调用 onMoveMonth；受控父级不采纳（min/max 或异步校验）时 pending 永久留存，之后任意翻月会把焦点落到陈旧日期。

修复：父级未接受月份时取消 pending；focusDate 前校验目标仍在 days() 区间；或设置短命超时。

#### P2-15 TimePicker 无初始值时把交互时刻的分钟/秒/毫秒带进结果

位置：TimePicker.context.ts:84-87。

现状：current = value() ?? new Date()；用户只点“9 时”得到 9:37:42.318，文本按 HH:mm 掩盖秒/毫秒，提交给表单的是带当前秒值的 Date。没有 baseDate 入口。

修复：新增 baseDate?: Date，或在 undefined 基准把 minute/second/ms 归零；文档写明。

#### P2-16 RadioGroup 用 button role=radio + 单个隐藏 input，原生 label for 点击无效

位置：RadioGroupItem.tsx:94-99；RadioGroup.tsx:117-133。

现状：button 不是 labelable 元素，只有经本仓库 Label（.click() 补偿）才响应；原生 <label htmlFor> 静默失去关联，item 也没有 aria-labelledby 兜底。每次选中增删 indicator span 触发 MutationObserver → tabStop 全组重算。

修复：改用真实 input 承载语义，或从 label for 反查 aria-labelledby；去掉 MutationObserver，用注册表返回值维护顺序。

#### P2-17 Resizable 面板卸载后不归一化，剩余面板总份额小于 100%

位置：resizable.lifecycle.ts:117-121；resizable.sizes.ts:110-114。

现状：注销只 remove(meta.id)，不重新 normalize；三面板 33/33/33 掉一个后剩 66.6，容器出现 1/3 空白；autoSaveId 下次仍是塌陷布局。

修复：注销回调对剩余面板 normalizeSizes + commit；adoptNewPanel 与 remove 合并成 rebalance。

#### P2-18 Resizable 键盘步长在 groupSizePx=0 时退化为 1000%

位置：useResizableHandle.ts:41；useResizablePanelGroup.ts:112-118。

现状：stepPercent = keyboardResizeBy / (groupSizePx() || 1) * 100；隐藏 Tab/display:none/首帧 clientWidth=0 时，10px 被换算成 1000%，一次 ArrowRight 顶到 max。jsdom 里 clientWidth 恒 0，现有测试可能固化“一步到底”。

修复：size 为 0 时直接 return，不要用 || 1；groupSizePx 可注入测试。

#### P2-19 AvatarImage 的用户 onError 覆盖内部失败回退

位置：AvatarImage.tsx:30-40。

现状：onError={handleError} 写在 {...others} 之前，others 包含用户 onError；用户回调替换内部 handleError，imageLoadFailed 不置位，AvatarFallback 永远不出现。

修复：omit onError，内部先 setImageLoadFailed(true) 再 callEventHandler(props.onError, e)。

#### P2-37 SelectTrigger 没有自己的 data-slot，ButtonGroup 的 select-trigger 选择器失效

位置：SelectTrigger.tsx:60-96；ButtonGroup.styles.ts:4；tests/components/select/select.integration.test.tsx:63,683,706。

现状：SelectTrigger 把 props 透传给 Button，但没有写 data-slot="select-trigger"；实际 DOM 是 Button 的 data-slot="button"。ButtonGroup.styles.ts 的 [data-slot=select-trigger] 圆角/宽度规则不会命中，Group 内的 Select 触发器拼接样式失效。测试注释明确写“data-slot="button" 而不是 select-trigger”，查询也用 [data-slot="select-trigger"], button 兜底，把偏差固化成契约。

修复：在 Button 之后显式传 data-slot="select-trigger"（Button 的 spread 顺序允许覆盖），同步测试；或把 ButtonGroup 选择器改成可覆盖的语义槽位。

置信度：确认。

### 5.3 数据、反馈与展示

#### P2-20 DataTable 的公开 pageIndex 与真实渲染页分叉

位置：createRowModel.ts:84-96；createTable.ts:66-68；dev/examples/data-table.tsx:249-252；测试 createRowModel.test.ts:366,379。

现状：读时钳制只用于 pageRows，table.state.pagination.pageIndex 仍是越界值。官方示例写法显示 Page 3 of 2；按钮 canPrev/canNext 用钳制值，与页码互相矛盾；传给 URL/服务端分页时会请求不存在的页。测试断言 pageIndex 保持 2，固化了越界状态。

修复：state getter 返回钳制后的 pageIndex，或把钳制写回 public state；所有导航统一用钳制值；修正测试。

#### P2-21 DataTable 状态切片只能非受控

位置：createTableState.ts:30-44；data-table.types.ts:127-138；createTable.ts:91-107。

现状：只有 initialState + onXxxChange，没有受控 state 输入，也不暴露 setSorting/setColumnFilters/setRowSelection；外部 URL/服务端分页无法写回。onXxxChange 存在但改模型不反映，容易被当成受控 API。

修复：CreateTableOptions 增加 state?: Partial<TableState>（或各切片 accessor），受控时 setter 只回调；同步 types/DESIGN/docs。

#### P2-22 DataTable 的 rowSelection 永久保留 false 键

位置：createTableState.ts:46-61；createTableSelection.ts:28-34；测试 createTable.test.ts:317。

现状：取消选中写 false，投影只置 false 从不 delete；一次全选后取消就留下 N 个 false，历史行 id 永久保留；每次 rowSelection 变更遍历整个 draft，O(历史行数)。Object.keys(rowSelection).length 不再等于选中数。

修复：取消选中 delete 键；投影 delete 叶子；测试改断言 {}。

#### P2-23 DataTable 重复 getRowId 静默合并选择键

位置：createTableRows.ts:66-82；createTableSelection.ts:28-34。

现状：id 重复时 cache 后写覆盖，两行共享选择键，勾选一行两行同时高亮；getIsAllPageRowsSelected 计数失真。常见触发：getRowId={row => row.name} 而 name 不唯一。没有 dev 警告。

修复：memo 内检测重复 id，dev 下 logger.warn 或 throw；文档写明 getRowId 必须唯一。

#### P2-24 Toast 在页面隐藏时创建的 toast 永远不会自动消失

位置：useToastLifecycle.ts:108-114,146-149,198-216。

现状：浏览器隐藏标签页挂起 rAF，setTimeout 仍会触发；定时器到点后 onAutoClose 已回调，finishClose 因 open=false 直接 return，既不排退场计时器也不再安排关闭。恢复可见后 rAF 置 open，但计时器已清掉，toast 永久留在 store。现有测试只覆盖未 open 时手动 close 是空操作。

修复：finishClose 在 !open 时记录 closeRequested，rAF 置 open 后立即执行；或自动关闭路径 skipAnimation 直接 onRemove；补“rAF 未执行前定时器到期”用例。

#### P2-25 Toast 的 live region 与第一条 toast 同帧挂载

位置：Toaster.tsx:67-73；ToastViewport.tsx:59-65。

现状：Show 在第一条 toast 出现时才插入整个 <ol aria-live>，容器与内容同帧进 DOM；多个读屏不会播报第一次新增，而 toast 的核心场景就是第一次通知。

修复：ToastViewport 始终挂载（空时 hidden/sr-only），只对内部 For 增删。

#### P2-26 MessageScroller 的 pendingScroll 是可写派生信号，配置变化会重新遮住视口

位置：message-scroller.anchoring.ts:85-89；MessageScrollerProvider.tsx:23-29；MessageScrollerViewport.tsx:49,55。

现状：createSignal(() => defaultScrollPosition !== "start") 依赖 provider options；初始定位后 setPendingScroll(false) 清遮罩，之后任何 autoScroll/scrollMargin/scrollEdgeThreshold 变化都会重新求值回 true（默认 end），视口重新 visibility:hidden，直到下一次内容变化。

修复：改为 prev => prev === false ? false : ...，或普通 signal + untrack 初始化；setPendingScroll(false) 是唯一清理路径。

#### P2-27 MessageScroller 滚动热路径没有 rAF 节流

位置：useMessageScrollerEffects.ts:96-101；resize-actions.ts:36-40；prepend-anchor.ts:85-104；dom-measure.ts:35-43,74-94。

现状：每个 scroll 事件同步 commitState（contentBottom 新建数组 + 尾部 rect）和 capturePrependAnchor（hint 失效时从第 0 行逐行 rect）。长会话快速滚动会触发数千次布局读取；scheduleVisibility 已 rAF 节流，说明作者知道要节流却漏了这两条。

修复：onScroll 只 schedule 一次 rAF，在帧回调里 commit+capture；hint 失效改二分/视口锚点。

#### P2-28 Image 默认 loader 与文档不一致，照文档实现服务端会 404

位置：image/lib/loader.ts:42-46；docs/components/image.md:37；Image.config.ts:16。

现状：defaultLoader 生成 /_image?url=…&w=…，文档写 /_next/image?url=…；config.path 仍是 /_next/image 且完全没被 defaultLoader 使用。用户按文档搭图片服务后，所有本地图片 src/srcSet 仍指向 /_image，全部 404（懒加载只显示空白）。

修复：统一路径（让 defaultLoader 使用 config.path，或文档改成 /_image）；文档明确“默认需要服务端，或必须传 loader/unoptimized”。

### 5.4 基础设施与生命周期

#### P2-29 useScrollEdges 只在挂载时观察首个子元素

位置：useScrollEdges.ts:61-67。

现状：resizeObserver.observe(el.firstElementChild) 只执行一次；挂载时没有子元素则永远不观察，首个子元素被替换后仍盯旧节点。MutationObserver 只在增删节点时 refresh，之后图片/字体变高不会更新，canScrollDown 保持 false，滚动箭头不出现。

修复：refresh/MutationObserver 里 unobserve 旧节点再 observe 新首子元素；或直接 observe(el) 捕获内容盒变化；补“空容器→插入内容→变高”用例。

#### P2-30 useFontLoader 多实例写同一 data-lang 时卸载互相踩踏

位置：useFontLoader.ts:104-116。

现状：每个实例独立快照 prev 并在卸载时无条件回写；实例 A(en, prev=null) 与 B(ja, prev=en) 同时作用于 documentElement，A 先卸载会删除属性，B 仍在生效但字体丢失；反之 B 卸载会把 en 写回。现有测试只覆盖单实例。

修复：模块级 WeakMap<HTMLElement, { count, value, original }> 引用计数；或写入前比较当前值是否仍是自己写下的值；补交错卸载用例。

#### P2-31 usePresence 把入场 animationend 当成退场结束

位置：usePresence.ts:135-171。

现状：handleEnd 只过滤子元素，不区分是哪条动画；打开后 100ms 内关闭时，enter 动画的 animationend 会先置 exitDone，节点在退场动画开始前卸载。resolveExitWaitMs 在 apply 阶段同步读 computedStyle，而 data-state 由同批渲染 effect 更新，读到的可能仍是上一状态。

修复：apply 时记录进入 closed 的 animationName，只在名字变化后的首个 animationend 置 exitDone；或改用 transition + propertyName 过滤。

#### P2-32 Tabs 的 id/tabindex 注册依赖 onSettled/effect，SSR 首屏全为 -1 且无 aria 关联

位置：TabsTrigger.tsx:47-61；TabsContent.tsx:22-25,43；Tabs.context.tsx:118-156。

现状：createEffect/onSettled 都不在服务端执行，ids/triggerOrder 在 SSR 始终为空；trigger aria-controls 为 undefined、tabindex 全部 -1、panel aria-labelledby 缺失。水合后才突然出现。SSR 当前暂缓，但这是 SSR 恢复的硬阻断，也是“首屏可静态输出”的契约缺口。

修复：trigger/content 的 id 在渲染期用 createUniqueId 写进 map；tabindex 起点用渲染期可得的首个 trigger 推导；补 renderToString 断言。

#### P2-33 Sidebar 移动端分支丢弃所有透传 props

位置：Sidebar.tsx:21-28,49-69,91-105。

现状：桌面分支 <div {...others}>，移动端 SheetContent 只写死 data-sidebar/data-mobile/side/class，id/aria-label/style/class/data-* 全部消失；按桌面效果写的布局与可访问性在手机上静默失效。

修复：移动端 Sheet 也展开 others，class 合并到 SheetContent。

#### P2-34 SidebarProvider 在受控被拒时仍写 cookie，且无 document 守卫

位置：SidebarProvider.tsx:32-48。

现状：受控 open 时父组件可拒绝变化，但 cookie 已写成用户想要的值；服务端下次按 cookie 初始化 defaultOpen，与用户实际看到的折叠状态相反。location 有守卫、document.cookie 没有；SSR 期间调用 setOpen 会 ReferenceError。

修复：cookie 写入放进 merged.open === undefined 分支；加 typeof document !== "undefined" 守卫；cookie 读写集中到模块。

#### P2-35 Accordion/Collapsible 的 data-open 契约与动画能力不一致

位置：AccordionItem.tsx:34；AccordionTrigger.tsx:60,82,89；Collapsible.tsx:37；CollapsibleContent.tsx:12-23。

现状：Accordion 的 data-open 是 "false" 存在属性，内部样式用 data-[open=true] 自洽，但对外与 Base UI/AGENTS 的 presence 语义冲突，也没有 data-closed。Collapsible 关闭时非 keepMounted 直接卸载、keepMounted 同步 hidden，没有退场动画窗口，也没有 data-starting-style/data-ending-style，实际不能做开合动画。

修复：统一 presence + data-closed；Collapsible 面板参考 AccordionContent 的 mounted memo，在 animationend/transitionend 后卸载/隐藏。

#### P2-36 Toast store 是模块级进程单例，SSR/多请求共享

位置：toast/state/store.ts:25-28,101-124；Toaster.tsx:47-51。

现状：storedToasts/publicToasts 在模块作用域创建，所有渲染共享；removeToast 只由客户端 Toast 的退场动画/兜底定时器调用。SSR 同进程多请求会共享同一份列表，服务端写入的记录不会自动清理；即使 Portal 在 SSR 不输出内容，store 仍泄漏到后续请求。Solid 2 文档明确模块作用域只应放常量，随请求创建的状态应放 Context。

修复：store 移入 createRoot/Context（每个 Toaster 或每个 SSR 请求一份），toast() 从 context 取；至少给服务端写入加 dev 警告并在渲染结束清空。

置信度：疑似（进程级共享确认；服务端写入是否进入 HTML 缺 renderToStream 实测）。

## 6. P3：维护性、死代码、文档与测试

### 6.1 死代码/重复实现

- Image 目录有 0 字节的 src/components/image/useImage.ts，无人 import；Image.utils.ts:45-58 有一段重复 JSDoc；ImagePreload.tsx 顶部注释仍说“通过 Portal 插入 document.head”，实际是 useHead + 手写 head 增删。
- src/components/ 下有 10 个空目录（autocomplete、checkbox-group、command、direction、input-otp、menubar、meter、native-select、otp-field、toolbar），没有 index.ts/导出/文档；它们让 check:docs 失败，也让人误以为这些组件已实现。menubar 连 tests/components/menubar 也是空目录。
- DropdownMenu 与 ContextMenu 仍有大量逐字重复：CheckboxItem、RadioItem、Label、Shortcut、Separator、SubTrigger、SubContent、Trigger 等；DropdownMenu 根又把 ContextMenu 的 commit/closeAll/isInsideMenu/registerMenuElement/outside-press 写了一遍。ContextMenu 3088 行、DropdownMenu 1218 行，改一处很容易漏另一处。
- Popover 自己维护一份 document pointerdown capture（usePopoverContent.ts:71-101），没用共享 useOutsidePress；SheetTrigger/AlertDialogTrigger 基本是 DialogTrigger 的复制。
- Test/构建配置的 .d.ts 被发布：dist/playwright.config.d.ts、vite.config.d.ts、vite.config.ssr.d.ts、vite.shared.d.ts、vitest.config.d.ts、vitest.setup.d.ts。unplugin-dts 只 exclude tests/**，没有排除根配置文件。
- 死 SSR 脚本：.github/scripts/check-ssr.mjs 与 check-hydration.mjs 不在 package.json 的任何 script 里，check-build-output 还明确禁止 dist/server；check-ssr 同时 import 客户端 @neut/ui 和 dist/server，即使接回也必失败。
- positioner 的 escaped 访问器在 create-positioner.ts:129 生产，但 createFloatingMiddleware 只调用 hide() 默认 referenceHidden，组件从不消费；docs/positioner.md 却列出它。
- AttachmentTrigger 的 component/type 在组件体创建时读取一次（AttachmentTrigger.tsx:16-23），运行时不响应 component 变化；同类 Item/Marker 已用 dynamic(() => merged.component)。

### 6.2 长函数（AGENTS 要求一般 ≤20 行）

- Calendar.tsx:32-188（156 行）、CalendarMonth.tsx:71-248（177 行）、DatePicker.tsx:32-162（130 行）。
- message-scroller.content-change.ts:33-84（50 行，没有不可拆分理由）。
- auto-update.ts:35-121（87 行）、usePresence.ts:113-173（apply 约 55 行）、useScrollLock.ts:47-102（56 行）、containing-block-offset.ts:104-135（32 行）。
- Checkbox.tsx:100-169 同时承担 id 推导、外部 label 反查、键盘代理、DOM 复位。

这些不是纯风格问题：本次的 Calendar 月份回跳、Toast close 早于 open、Tooltip 关闭可见性都藏在这些多职责函数里。

### 6.3 测试把错误语义固化成契约

- tests/components/data-table/createRowModel.test.ts:366-381：断言过滤后 state.pagination.pageIndex 仍为 2（pageCount 已是 2），把 DT-1 的越界状态写死。
- tests/components/data-table/createTable.test.ts:317：断言取消全选后 rowSelection 保留 { "0": false, "1": false }，把 DT-3 的键膨胀写死。
- tests/components/sidebar/SidebarMenuSubButton/SidebarMenuSubButton.test.tsx:14-49：断言 data-active="false"，不断言 [data-active] 选择器是否命中，掩盖 P1-02。
- tests/components/accordion/AccordionContent/AccordionContent.test.tsx:71-130：断言 data-open="false"，把非 presence 契约写死。
- tests/components/questionnaire/QuestionnaireChoice/useQuestionnaireChoice.test.tsx:482-548：用 detached fake input 断言 cancel 只影响模型，从未渲染真实 input 检查 checked 是否复原，掩盖 QN-2。
- tests/hooks/useFocusTrap.test.tsx:70-89：打开前后焦点都在 trigger，无法发现焦点归还/退场问题；tests/hooks/useScrollEdges.test.ts:302-319 的“卸载后不监听”只断言不抛错，监听器还在也会过。
- 大量 flush() 是仪式性的：5,597 条用例中有 10,000+ 次 flush，部分连续调用之间没有状态变化；flush 应只在真实写后使用一次。

### 6.4 文档漂移

- docs/components/select.md:30 写 value: T | null，实现 SelectProps.value 也接受 null，但 setValue 不接受 null，组件没有内建清空命令；:83 写外部点击 stopPropagation，useOutsidePress.ts:16-22 明确不阻断；:44/关闭态“不卸载”只在没有 items 时成立。
- docs/components/image.md:27 写 unoptimized“仍生成 srcSet 结构”，loader.ts:78-80 实际返回 srcSet undefined；:37 写 /_next/image，实现是 /_image；:43-45 承认 ImageConfigContext 没有从包导出，用户无法按文档提供全局配置。
- ButtonGroup.styles.ts:4 用 [data-slot=select-trigger] 给 SelectTrigger 拼接圆角/宽度，但 SelectTrigger 没有自己的 data-slot，实际渲染 Button 的 button；测试用 [data-slot=select-trigger], button 兜底，把这个偏差固化了。
- TESTING.md:29-32 仍写 functions 3813/3813、branches 5051/5404=93.46%、statements 10803/10811=99.92%、lines 8966/8967=99.98%；当前实测是 functions 4529/4531=99.95%、statements 99.82%、branches 98.35%、lines 99.96%。数字过期，且 functions 已不达标。
- SOLID2_MIGRATION.md:34-41 同时写“SSR 产物已闭合/dist/server”和“当前不生成 dist/server”；旧报告把这些历史状态当现状。
- E2E_EXAMPLE_AUDIT.md 是 2026-12-02 的 59 页快照，不应作为当前门禁结论；文件头需要明确标注历史。

## 7. 组件矩阵（60 个）

评分是“Solid 2 原生度 + 当前契约质量”的综合估计，5 最好；只列仍然成立的主要问题。未单列的简单展示组件通常为 4–5 分。

| 组件 | 评分 | 主要问题 | 优先动作 |
| :--- | :---: | :--- | :--- |
| accordion | 3.5 | data-open="false" presence 冲突；onValueChange 无 details；Trigger 强制内部 id | 统一 presence + data-closed；补 details |
| alert | 4.5 | 基本无 | 保持 |
| alert-dialog | 3.5 | 继承 Dialog 的焦点/Overlay 问题；Trigger 复制 DialogTrigger | 随 Dialog 修；抽共享 Trigger |
| aspect-ratio | 5 | 无 | 保持 |
| attachment | 3.5 | Trigger component 创建期快照；无 disabled 语义 | dynamic 响应式；补状态 |
| avatar | 3.5 | AvatarImage 用户 onError 覆盖内部失败回退；默认 alt 英文 | omit onError 并组合；i18n |
| badge | 5 | 无 | 保持 |
| breadcrumb | 4.5 | Ellipsis 的 sr-only "More" 不可覆盖；默认 nav label 英文 | 补 label prop |
| bubble | 4.5 | 无 | 保持 |
| button | 4.5 | DEV 警告写在 children compute 里；type 可被 rest 覆盖 | 移到 effect；保护 type |
| button-group | 4.5 | 无 | 保持 |
| calendar | 2.5 | month 派生回跳；grid 结构；RTL 默认 ltr；today/labels 漏 DOM；pending 不清 | 拆 useCalendarMonth/useMonthGrid；修 ARIA |
| card | 4.5 | 默认值 merge 的 undefined 透传风险 | accessor 归一 |
| carousel | 3.5 | 非当前 slide 仍可 Tab；aria-hidden="false"；默认英文 Slide N | inert + 测量可见性 |
| checkbox | 3 | Field 内 label/invalid/describedby 断裂；onClick 类型层面丢弃；default 快照 OK | 接入 Field；补状态 |
| collapsible | 2.5 | 无退场动画窗口；data-open 字符串；缺 disabled | 参考 AccordionContent；统一 presence |
| combobox | 2.5 | 无 Escape 层；data-side 请求值；Clear cancel；options 缓存；default 快照 OK | 接 useEscapeLayer；placement 派生 |
| context-menu | 3 | 用户 id 破坏 aria-labelledby；子菜单定时器；scrollIntoView；与 Dropdown 重复 | 修 id；清理定时器；抽共享根 |
| data-table | 2.5 | pageIndex 分叉；无受控 state；false 键膨胀；重复 id；columns 非响应式 | 钳制写回；受控切片；delete 键 |
| date-picker | 3 | value undefined 无法表达受控空值；Popover/Calendar 继承问题 | value: Date \| null |
| dialog | 3.5 | Overlay 无门禁；焦点在 open=false 时归还但 surface 仍挂载；root 渲染额外 div | 修 Presence 生命周期；收口零件 |
| drawer | 3.5 | 继承 Dialog 焦点/Overlay 问题；swipe 算法未深审 | 随 Dialog 修；补真机 |
| dropdown-menu | 3 | 用户 id 破坏 aria-labelledby；与 ContextMenu 重复；scrollIntoView | 修 id；抽共享根 |
| empty | 5 | 无 | 保持 |
| field | 2 | 只对 Input/Textarea 聚合；Field 根无 data-invalid；FieldTitle data-slot 写错 | 统一控件注册协议 |
| hover-card | 3 | onFocusIn 被覆盖；关闭可见性依赖动画；默认英文 Hover card | 组合 handler；opacity 绑 isVisible |
| image | 2.5 | onLoad 伪事件；默认 /_image 与文档不一致；unoptimized 文档反了；空文件 | 修事件；统一 loader/文档 |
| input | 3.5 | Field 控制 id 注销缺失；aria-invalid 优先级与 describedby 相反；emit 不走 callEventHandler | 补 cleanup；统一合并方向 |
| input-group | 3.5 | Addon 用 parentElement.querySelector 聚焦，可能点错控件；rest 可覆盖 role | 用 data-slot 精确查找；保护 role |
| item | 4.5 | 默认值 merge 的 undefined 透传风险 | accessor 归一 |
| kbd | 5 | 无 | 保持 |
| label | 3.5 | for 查找依赖 CSS.escape 与全局 query；原生 label 对 RadioGroupItem 无效 | Field/control 注册表 |
| marker | 4.5 | 默认值 merge 的 undefined 透传风险 | accessor 归一 |
| message | 4.5 | 无 | 保持 |
| message-scroller | 2.5 | pendingScroll 派生重置；scroll 热路径；O(n) 可见性；长函数 | 修派生；rAF 节流；二分 |
| number-input | 3.5 | 默认英文按钮名；隐藏 input 与可见 input 的 Field 关联未注册；base 语义 | 接 Field；i18n |
| pagination | 3.5 | data-active="false" 存在属性；默认 aria-label 英文 | presence；i18n |
| popover | 3.5 | 自写 outside press；Tooltip 式关闭可见性；rest 可覆盖 role | 用共享 useOutsidePress |
| progress | 4.5 | 无 indeterminate；NaN 未防护 | 后续补 |
| questionnaire | 2.5 | SSR 首屏全 hidden；cancel 不回滚 DOM；答案注册泄漏；2800 行 | 修取消回写；SSR active 派生 |
| radio-group | 3 | 原生 label for 无效；MutationObserver 全组重算；context 手写 | 真实 input 或 aria-labelledby；去 observer |
| resizable | 3 | Handle 丢用户事件；Panel 丢 ref；卸载不归一；size=0 步长 1000% | 组合事件；rebalance |
| scroll-area | 3.5 | ScrollBar 键盘聚焦时 opacity-0 不可见；默认 aria-label 英文 | focus-visible 显示；i18n |
| scroll-arrows | 3.5 | 覆盖率门禁失败；class 表达式函数未覆盖 | 补测试/简化 class |
| select | 2.5 | 无 details；无 items 时常驻整棵选项树；用户 id 破坏 aria；缓存不清理 | 补 details；卸载策略；id 注册 |
| separator | 5 | 无 | 保持 |
| sheet | 3.5 | 继承 Dialog；Trigger 复制 DialogTrigger | 随 Dialog 修 |
| sidebar | 2.5 | data-active false 全亮；移动端丢 props；cookie 受控被拒仍写 | 统一 presence；转发 props |
| skeleton | 5 | 无 | 保持 |
| slider | 3 | 组合式 thumb 无名字（文档要求调用方传）；thumb 可覆盖 ARIA | 从 context 派生 label 兜底 |
| spinner | 4.5 | 默认 aria-label "Loading" 英文 | i18n |
| switch | 3 | Field 内无 label/invalid；default 快照 OK | 接入 Field |
| table | 4.5 | 无 | 保持 |
| tabs | 3 | SSR id/tabindex 注册为空；TabsList rest 覆盖 role/aria；无 details | 渲染期 id；保护 role |
| textarea | 3.5 | Field 控制 id 注销缺失；onValueChange 在 preventDefault 后仍触发；onChange 与 Input 不一致 | 统一输入契约 |
| time-picker | 3.5 | 无 baseDate，交互时刻的秒/毫秒进入结果；默认英文单位名 | 加 baseDate；i18n |
| toast | 2.5 | 隐藏页创建永不消失；live region 同帧；模块单例 SSR；默认英文 | 修 pending close；常驻 live region |
| toggle | 4.5 | default 快照 OK；rest 可覆盖 data-state/aria-pressed | 保护状态属性 |
| toggle-group | 4 | 手写 context 与共享 createRequiredContext 不一致；item onFocus 内部先于用户 | 统一 context；组合 handler |
| tooltip | 3 | aria-describedby 被丢；关闭可见性依赖动画；Arrow 渲染期 gBCR | 合并 aria；opacity 绑 isVisible |

## 8. 与 shadcn / Base UI 的功能对齐

### 8.1 缺失组件

当前 60 个已导出组件覆盖了 shadcn 的结构型组件与 AI 组件，但以下高价值组件仍缺失（对应目录为空或不存在）：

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

空目录本身不是实现；不要把它们计入“已覆盖”。

### 8.2 已有组件的功能语义缺口

- Field：只对 Input/Textarea 聚合 label/description/error/invalid；Checkbox/Switch/Radio 在 Field 内脱节。
- Calendar：月份状态会回跳；grid 结构不合规；RTL 默认错误；today/labels 漏 DOM。
- Collapsible：没有可动画的在场语义，也没有 disabled。
- Select：没有 ChangeEventDetails；无 items 时常驻；用户 id 破坏 aria。
- Combobox：没有 Escape 层；data-side 不是最终方向；Clear cancel 不一致。
- DataTable：没有受控 state；pageIndex 对外分叉；rowSelection 键膨胀；columns 非响应式。
- DatePicker：无法表达受控空值。
- TimePicker：没有 baseDate，结果带交互时刻的秒/毫秒。
- Toast：隐藏页创建的 toast 不会消失；live region 首条不可靠。
- Image：默认 loader 路径与文档不一致；onLoad 事件不完整；过度移植。
- Tabs/Questionnaire：SSR 首屏依赖客户端注册，恢复 SSR 前必须重做。

### 8.3 API 面收敛

以下内容应删除或标 deprecated：

- SelectContent 的 placement 兼容别名（1.0 删除）、无 items 时“必须常驻”的隐含契约。
- Popover 自写的 outside-press 分支，统一走 useOutsidePress。
- Image 的 legacy priority/onLoadingComplete（已标 deprecated，但实现仍保留分支）。
- positioner 的 escaped 访问器（当前永不产生，文档却承诺）。
- Toast 的 theme/richColors 旧兼容项（若 variant 已覆盖）。
- 空组件目录与对应测试空目录。

### 8.4 应摒弃的上游/历史低质量模式

- 用 animationend + 硬编码 200/300ms 的 Presence 分散在各组件（已部分收敛，仍需统一与 reduced-motion）。
- 在 document 捕获阶段 stopPropagation（当前已改为不阻断，继续保持）。
- ref 回调里用 signal+effect 猜卸载（createRefEffect 可保留为兼容，但新代码优先 ref 指令工厂/onSettled）。
- 手写 roving/registry + 每个 item effect（Select/Combobox/RadioGroup/ToggleGroup/Tabs 仍不同程度存在）。
- 用 queueMicrotask 模拟挂载后初始化（Resizable/Questionnaire）。
- 用 effect 回写派生状态（Tabs/Combobox/data-table 已部分修，仍有 finalFocus 等）。
- 硬编码英文 aria-label/placeholder：不属于上游问题，是本仓库的 i18n 债务。

## 9. 测试、工具与文档

### 9.1 门禁

- test:coverage 失败：functions 99.95%，ScrollArrows.tsx:32/37 未覆盖。
- check:branches 失败：5 条未分类（上述 + ToastIcon:52），另有 ComboboxList:25 deferred。
- check:docs 失败：10 个空目录；脚本不打印名单。
- check:build 通过；build 通过。
- check:branches 的分类启发式会把多行三元当 JSX 归因产物（P1-10），因此“零遗漏”不可信。
- 白名单把 usePresence.ts:121 与 DrawerContent.tsx:39 的 SSR 分支标为“由 check-ssr/check-hydration 覆盖”，但这两个脚本没有任何 script 入口，check-build-output 还禁止 dist/server。理由不成立。

### 9.2 测试质量问题

| 问题 | 证据 | 影响 |
| :--- | :--- | :--- |
| flush 仪式化 | 5,597 用例中 10,000+ 次 flush；部分断言之间无状态变化 | 测试与微任务时序强耦合 |
| 断言当前实现而非用户结果 | Sidebar data-active="false"、Accordion data-open="false"、DataTable pageIndex 保持 2 | 错误语义被固化成契约 |
| cancel 只测模型不测 DOM | QuestionnaireChoice 用 detached fake input | 取消后 input.checked 未回滚被掩盖 |
| 焦点用例没有先移走焦点 | useFocusTrap.test.tsx:70-89 | 无法发现焦点归还时机错误 |
| 监听器泄漏用例只断言不抛错 | useScrollEdges.test.ts:302-319 | 监听器未移除也会通过 |
| SSR 缺位 | check-ssr/check-hydration 不运行；0 个真实 renderToString | Tabs/Questionnaire/Toast 的 SSR 问题无保护 |
| 浏览器布局缺位 | jsdom；Scroll/Resize/positioner 只做 mock | 拖拽、滚动、动画、RTL 的真实行为未覆盖 |

### 9.3 文档漂移

见 §6.4。本次已更新 docs/components/select.md、docs/components/image.md、TESTING.md、SOLID2_MIGRATION.md、E2E_EXAMPLE_AUDIT.md；ButtonGroup/data-slot 等实现问题保留为待修项（P2-37）。

## 10. 修复路线

### 批次 0：恢复门禁（最高优先，1–2 天）

1. 补 ScrollArrows class 表达式与 ToastIcon default type 的测试，恢复 test:coverage/check:branches。
2. 修 check:branches 的 branch 区间分类；为 TooltipArrow align=end、Switch disabled=false、ComboboxInput aria-invalid、SliderControl data-disabled 补用例。
3. 删除空目录；修 check:docs 输出并在组件数口径上只统计含 index.ts 的目录。
4. 删除或归档未运行的 check-ssr/check-hydration；修正 check:branches 的 SSR 白名单理由。

### 批次 1：契约回归（2–4 天）

1. Field 控件注册协议：Checkbox/Switch/RadioGroupItem/NumberInput 注册 id，Field 根写 data-invalid，补 label/description/error 关联测试。
2. 统一 data-* presence：Sidebar/Accordion/Collapsible/Pagination/Toast；补选择器结果测试。
3. 自定义 trigger id 后 aria 关联：Select/DropdownMenu/ContextMenu；补用户 id 回归。
4. Tooltip/HoverCard 的 aria-describedby 合并；ResizableHandle 事件组合与 ref 合并；AvatarImage onError 组合。
5. 修 DatePicker value: Date | null、Calendar month 派生、Calendar RTL 默认、Calendar props 漏 DOM。
6. 修 Image onLoad 事件、loader 路径/文档、删除空 useImage.ts。

### 批次 2：生命周期与可访问性（1 周）

1. Dialog/Drawer 焦点归还改绑 show；DialogOverlay 门禁/去重；useFocusTrap 可见性过滤。
2. Tooltip/HoverCard/Popover 关闭可见性统一绑 isVisible + skipWhenNoAnimation。
3. Toast 隐藏页关闭 pending、live region 常驻、SSR store 语境化。
4. Combobox 接入 useEscapeLayer，修 data-side/placement、Clear cancel、chip reason。
5. Select 补 ChangeEventDetails、关闭态卸载策略、缓存清理。
6. 菜单子定时器、scrollIntoView、重复 Trigger/根状态机抽取。

### 批次 3：数据与性能（1 周）

1. DataTable pageIndex 写回、受控 state、rowSelection delete、重复 id 警告、columns 响应式。
2. MessageScroller pendingScroll 派生、scroll rAF 节流、可见性 O(可见) 优化。
3. RadioGroup 去 MutationObserver、原生 label 关联。
4. Resizable 卸载归一、groupSizePx=0 退化安全。
5. useScrollEdges/useFontLoader 生命周期修复。

### 批次 4：SSR 与 i18n（持续）

1. 明确 CSR-only 或恢复 SSR；恢复时重写 dist/server、Tabs/Questionnaire 的渲染期 id/active、Toast store 语境。
2. 统一 labels 注入（Select/Combobox/Toast/Calendar/Carousel/ScrollArea/Spinner/NumberInput）。
3. 按 §8.1 补 Command/Menubar/NavigationMenu 等，而不是保留空目录。
4. 把 check:branches 升级为 AST/区间规则，把文档漂移纳入 check:docs。

## 11. 旧报告清理记录

本次清理原则：当前报告只保留**当前仍成立**的问题；已修复项、过期计数、与代码矛盾的结论从当前报告移除。

| 文件 | 处理 |
| :--- | :--- |
| AUDIT_REPORT.md | 由本报告整体替换。旧版中“functions 100%/branches 98.36%/门禁全绿”“P1-01 默认值已全部修复”“P1-03 用户 id 已全部修复”“P1-06 Field ARIA 已修复”“P1-12 Calendar 已修复”“P1-10 Select 生命周期已修复”等结论与当前代码/门禁不符，已删除；旧版 60 组件矩阵按本次重审更新。 |
| SOLID2_AUDIT_REPORT.md | 保留为归档索引，更新归档日期与“当前报告”指针；不再保留旧 P0/P1 明细和过期计数。 |
| SOLID2_MIGRATION.md | 修正 §34-44 的自相矛盾：删除“dist/server 已生成、check:build 跑 SSR”的旧描述，改为当前单份客户端产物 + SSR 暂缓；更新覆盖率/测试计数；默认值后续项指向本报告。 |
| SOLID2_FOLLOWUPS.md | 保留 signal/store 选型计划，但把“默认值快照问题已单独立项 P1-01”改为指向本报告 §P1-01/P2-26，避免引用旧编号。 |
| E2E_EXAMPLE_AUDIT.md | 保留为 2026-12-02 的历史浏览器快照；文件头加“非当前结论，当前基线见 AUDIT_REPORT.md”。 |
| TESTING.md | 只更新 §1.1 的“当前实测”行到本次真实数字；阈值本身不下调（functions 目标仍为 100%）。 |
| docs/components/select.md、docs/components/image.md | 修正 §6.4 列出的 value 类型、关闭态挂载条件、outside-press 传播、/_image 路径与 unoptimized 语义漂移；ButtonGroup/data-slot 问题作为待修项保留在本报告 P2-37。 |

## 12. 2026-12-08 修复进展

本轮只改了源码、测试、门禁脚本与文档，未提交/未发布。已修项：

| 条目 | 状态 |
| :--- | :--- |
| P0-01 门禁 | check:docs 已恢复并补诊断输出；空组件目录已删除；check:branches 改按完整 loc 区间分类并修正 ref 误判；ScrollArrows/ToastIcon 覆盖补齐 |
| P1-01 Field | Checkbox/Switch 注册 field control、合并 describedby/invalid；Field 根写 data-invalid；Input/Textarea 注销 control；控件栈避免交替卸载误清 |
| P1-02 状态属性 | Sidebar/Accordion/Collapsible/Pagination/Toast/Slider/Switch 改为 presence；补 data-closed；测试同步 |
| P1-03 触发器 id | Select/Dropdown/ContextMenu 的 popup labelledBy 改读实际 trigger id；补自定义 id 回归；子菜单改用子触发器 id |
| P1-04 aria-describedby | Tooltip/HoverCard 与用户值合并；补开关两态测试 |
| P1-05 Combobox Escape | 接入 useEscapeLayer；补 chip 焦点下 Escape 回归 |
| P1-06 Calendar | 展示月份改一次性 seed（untrack）；补 defaultMonth 变化、range 跨月、取消选中回归 |
| P1-07 Resizable | Handle 六个事件组合用户处理器；Panel/Handle ref 合并；补 preventDefault/ref 测试 |
| P1-08 Image onLoad | 合成事件补 currentTarget；测试断言 |
| P1-09 DatePicker | value/defaultValue/onValueChange 改 Date \| null；补清空与再次取消选中测试 |
| P1-12 Calendar RTL | 去掉默认 ltr，交给 computed direction；补 dir=ltr 键盘测试 |
| P2-01 Select details | onValueChange/onOpenChange 补 ChangeEventDetails、reason、cancel；取消选中不关面板；补 Select 测试与文档 |
| P2-02 Select 关闭态 | 默认关闭即卸载 Portal；trigger 打开后按注册完成的 items 补初始高亮；deferItems 保留预热；补无 items 卸载/受控 label 测试 |
| P2-03 Combobox placement/Presence | data-side/data-align 改最终 placement；接入 usePresence，补 data-open/data-closed 与退场卸载测试 |
| P2-04 Combobox clear/chip | Clear 检查 cancel 返回值；chip 传 chip-remove；移除 chip 不清过滤词 |
| P2-05 HoverCard onFocusIn | omit 并组合用户处理器；补测试 |
| P2-06 关闭可见性 | Tooltip/HoverCard 外层 opacity/pointer-events 绑 isVisible；Popover 已有 |
| P2-07 DialogOverlay | 用 show() 门禁，关闭后不再留下可点遮罩；手动组合时检测外部遮罩并隐藏内建遮罩，避免双遮罩；补测试 |
| P2-16 RadioGroup 复核 | button 属于 labelable 元素，外部 Label for 指向 item id 可正常选中；补浏览器语义回归，无需改实现 |
| i18n - Avatar | 无 alt 时输出空 alt（装饰图片），不再硬编码英文 "Avatar Image"；测试同步 |
| i18n - QuestionnaireError | requiredMessage / optionalMessage 可覆盖默认英文提示；补本地化测试 |
| Questionnaire SSR | 描述/错误在渲染期登记 SSR id；fieldset 先解析 children 再计算 aria-describedby，SSR 首帧即可输出关联；保留 describedBy 显式入口 |
| Menu 去重复核 | DropdownMenu 的 item/subtrigger/checkbox/radio 已直接复用 context-menu.items 的 hooks；无需再拆 |
| Combobox 缓存复核 | optionId 已按 retain/release 引用计数回收，disabledMap 同步清理；剩余清单移除 |
| P2-08 FocusTrap | 可聚焦选择器补 contenteditable/iframe/media/summary；checkVisibility/inert 过滤；补隐藏节点测试 |
| P2-10 子菜单定时器 | 根菜单关闭清悬停 timer；openSubmenu 检查 root.open |
| P2-11 选项缓存 | Select 注销时回收 optionId；非当前值的 labelCache 删除，已选 label 保留 |
| P2-15 TimePicker | 无值时分钟/秒/毫秒归零；补“只选小时”测试 |
| P2-25 Toast live region | 空视口常驻，第一条 toast 只增删内部 For；测试同步 |
| P2-28 Image loader | defaultLoader 使用 config.path，默认配置改为 /_image；补自定义 path 测试与文档 |
| P2-30 FontLoader | 同一元素多实例用语言栈，交错卸载保留仍在生效的 data-lang；补测试 |
| P2-31 Presence | 关闭时等退场 animationstart 记录动画名，只认该名字的 animationend；补入场 end 误判测试 |
| P2-35 Collapsible | 补 data-open/data-closed；有 CSS animation 时保留退场并在 animationend 后卸载，无动画时立即卸载（skipWhenNoAnimation），不再白等 300ms；keepMounted 才 hidden |
| P2-36 Toast SSR | 抽出 createToastStore；Toaster 支持 store prop；公开 createToastStore/ToastStore，补独立实例与 Toaster 隔离渲染测试；文档补 SSR 用法 |
| i18n 债务 | 审计所有默认英文文案的覆盖入口，新增 docs/i18n.md 统一说明；Avatar 默认 alt 与 QuestionnaireError 文案已本地化 |
| dev 性能 - Select 预热 | `deferItems` 不再在 setTimeout(0) 里预热选项；多个年份下拉曾在页面加载时集中注册上千项并阻塞主线程，触发 setTimeout 100ms+ 告警。改为首次打开时才挂载 |
| Checkbox 焦点告警 | 隐藏原生 input 从 aria-hidden 改为 inert；label 转发/程序化 click 仍能切换，但不会把焦点移入 aria-hidden 子树，消除 Chrome "Blocked aria-hidden" 警告 |
| dev 性能 - DataTable rAF | Solid performance tracks 保留但关闭 rich 模式并只画 >=5ms 运行；默认 rich 在每个 span 生成 performance.measure，data-table 首次挂载 rAF 从 75ms 降到约 42ms，低于浏览器长任务告警阈值 |
| P2-32 Tabs SSR | trigger/content id 改为渲染期派生（rootId+value），SSR 首帧即有 aria 关联；选中项首帧 tabindex=0 |
| P2-09 Dialog 焦点 | 焦点陷阱跟随 show && open |
| P2-12 Calendar grid | 表头补 row/columnheader |
| P2-13 Calendar props | today/previousMonthLabel/nextMonthLabel 不再漏到 DOM |
| P2-17/18 Resizable | 面板卸载后归一化；groupSize=0 时键盘步长 0 但保留折叠 |
| P2-19 AvatarImage | 用户 onError 与内部失败回退组合 |
| P2-20 DataTable pageIndex | 公开 state.pagination 返回钳制后的 pageIndex |
| P2-21 DataTable 受控 state/columns | state 支持按切片受控；columns 支持 accessor，列集合/访问器随外部变化；补测试与文档 |
| P2-22/23 DataTable selection | false 键删除；rowSelection 不再膨胀 |
| P2-24 Toast 隐藏页 | closeRequested 在入场 rAF 后补收尾；补测试 |
| P2-26 MessageScroller | pendingScroll 改一次性 seed，provider 配置变化不再重新遮罩 |
| P2-27 MessageScroller | scroll 热路径合并到下一帧 rAF；测试脚手架 flushState 推进一帧 |
| P2-29 useScrollEdges | 首个子元素替换时重新 observe |
| P2-33/34 Sidebar | 移动端转发 props/class；cookie 只在非受控落地且加 document 守卫 |
| P2-37 SelectTrigger | 补 data-slot="select-trigger" |
| 浏览器验证补充 | FieldLabel 对原生 input 不再阻止默认 focus；Tooltip hover 打开后全局 Escape 可关闭；Resizable 命中区补 content/z-index，Chromium 拖拽通过 |
| 其他 | 删除 0 字节 useImage.ts、10 个空组件目录；TESTING/旧报告/Select/Image 文档同步；新增 tests/playwright/interactions.e2e.ts |

当前审查项已全部处理完毕；后续属于新功能/性能专项，不再作为本报告遗留缺陷。



本轮验证（2026-12-08 修复后）：

- bun run check：通过（根 + positioner tsc、Biome）。
- bun run test:coverage：**通过**；根 5,654 测试 / 470 文件，positioner 253 测试 / 14 文件；functions 100%、statements 99.85%、branches 98.52%、lines 99.98%。
- bun run test:e2e:strict：**通过**（Chromium：全部 dev 示例审计 + field/select/combobox/calendar/resizable/sidebar/tooltip 交互回归，无 console error / pageerror）。
- bun run check:branches：**通过**，根与 positioner 均 0 未分类缺口。
- bun run check:docs：**通过**，60 个组件目录均已登记。
- bun run build / check:build：通过。
- bun run check:solid2：通过。

## 附录 A：本次验证命令

    bunx tsc --noEmit
    bunx tsc -p packages/positioner/tsconfig.json --noEmit
    bunx biome check src tests packages/positioner/src packages/positioner/tests .github/scripts vite.config.ts vite.config.ssr.ts vite.shared.ts vitest.config.ts vitest.setup.ts playwright.config.ts
    bun run check:solid2
    bun run test
    bun run test:coverage
    bun run check:branches
    bun run check:docs
    bun run build
    bun run check:build

## 附录 B：证据强度与未覆盖

- 确认：源码直接可判，或探针/门禁实测；本报告绝大多数 P1/P2 属于此类。
- 高：代码路径确定，但未做真实浏览器/SSR 端到端；包括 Combobox Escape 的 chips 焦点路径、Toast 隐藏页 rAF、FocusTrap 可见性、Tabs/Questionnaire SSR、Resizable 拖拽、Image 服务端 404。
- 疑似：Toast 模块单例跨请求是否进入 HTML（缺 renderToStream 实测）；TimePicker 面板点击探针未命中（以源码为据）。
- 未覆盖：dev playground 的逐页真实交互、所有 59 个示例的浏览器重跑、真实读屏（NVDA/VoiceOver）、真实 Safari/Firefox 的布局差异。恢复这些验证前，不应把本报告当作“所有交互已确认”。
