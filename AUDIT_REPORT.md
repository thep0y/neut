# @neut/ui 代码审查报告

- 审查日期：2026-11-24
- 审查对象：/home/thepoy/neut/ui（@neut/ui，60 个组件、positioner、hooks、utils、构建与 CI）
- 审查方式：逐文件读源码；对照 AGENTS.md、各组件 DESIGN.md、docs/ 与 Base UI/shadcn 语义；用仓库外的临时 Vitest 探针复现关键交互；用 babel-preset-solid 编译 JSX 确认事件覆盖顺序；用 dom-accessibility-api 计算可访问名称；用 Tailwind 4.3.3 compile 验证变体语义；全量跑类型检查、Biome、测试/覆盖率、分支门禁与构建。
- 结论标注：除明确写“疑似”的条目外，其余均为源码/编译/探针可证的“已确认”。

## 0. 结论摘要

这个仓库的工程基础明显好于多数同类手写组件库：positioner 分层清楚，受控/非受控模式大体统一，测试量很大，文档与 DESIGN 覆盖面广，类型检查、Biome、两级覆盖率门禁和构建当前都能通过。

但“门禁全绿”掩盖了一类系统性问题：测试主要验证“元素存在/属性存在/当前实现的结果”，很少验证“真实键盘、真实表单、真实动画、真实浏览器布局、SSR、RTL、嵌套浮层”。因此大量缺陷能在 5044 个测试全绿的情况下存在，部分测试甚至把错误行为写成了预期。

按影响排序，最需要先处理的是：

1. P0：bun run build:positioner 会把 JS 输出写进仓库根 dist/，覆盖 UI 入口 dist/index.js，导致 @neut/ui 包入口变成 positioner（UI 组件全部消失）。packages/positioner/dist 反而没有 JS。
2. 键盘/无障碍阻断：ContextMenu 与 DropdownMenu 的 Tab 被 preventDefault 吞掉；Checkbox 完全不能用键盘勾选，且 aria-label 被自引用 aria-labelledby 清空；Combobox 在分组模式与 chips 模式下键盘不可用/会写坏 value；Carousel 在未传 index 时把所有 slide 都设为 aria-hidden。
3. 真实交互被浮层实现破坏：Drawer 内点 Select 选项会关闭 Drawer；Popover/Select 在 document 捕获阶段 stopPropagation 吞掉全页 pointerdown；一次 Escape 关闭整叠浮层；Dialog/Sheet 关闭完全依赖 animationend，没有兜底。
4. 公开 API 静默失效：DropdownMenu 忽略 details.cancel()；RadioGroup 的 name、Accordion 的 disabled/loopFocus/hiddenUntilFound/keepMounted、Toast 的 swipeDirections/expand、Popover 的 modal 等大量 prop 没有接线或只接了一半。
5. 响应式/RTL 名存实亡：Sidebar 的 isMobile 是快照，跨断点后移动端没有侧边栏；Tabs/Accordion 默认 dir="ltr" 覆盖外部 RTL；cn-rtl-flip 被 7 处使用但样式表里没有定义。

下面先列 P0/P1，再按域列 P2，最后列 P3、组件矩阵、修复路线与验证基线。

## 修复进度（2026-11-24，第一批）

| 条目 | 状态 | 分支 / 提交 | 说明 |
|---|---|---|---|
| P0-1 positioner 构建覆盖根 dist | 已修复 | fix/build-positioner-output / a5692bf | 改用绝对 outDir；build:positioner 链上产物守卫；CI 增加 check:build |
| P1-1 菜单 Tab 被吞 | 已修复 | fix/menu-tab-focus / 8538203 | 移除 preventDefault，保留 closeAll 还焦；补单元 + 集成用例 |
| P1-2 Checkbox 无键盘 | 已修复 | fix/checkbox-keyboard / 0e2f814 | Space/Enter 走 input.click；支持用户 onKeyDown preventDefault |
| P1-3 Checkbox aria-label 被清空 | 已修复 | fix/checkbox-aria-label / 0686c85（stacked 于 keyboard） | 仅在调用方没有 aria-label/aria-labelledby 时输出自引用；#125 合并后 retarget 到 main |
| P1-12 Toast 展开态与渲染脱钩 | 已修复 | fix/toast-expand / 41a3217 | expand/hover/hotkey 共用 expanded；渲染条数与布局同源，热键可收起 |

验证：五个 PR 分支已逐支跑完整门禁（bun run check、bun run test:coverage、bun run check:branches、bun run build:positioner、bun run build；P0 分支另跑 bun run check:build），全部通过。

- fix/build-positioner-output：446 files / 5044 tests，覆盖率 statements 99.92 / branches 93.29
- fix/menu-tab-focus：446 files / 5045 tests，覆盖率 99.92 / 93.29
- fix/checkbox-keyboard：446 files / 5050 tests，覆盖率 99.92 / 93.30
- fix/checkbox-aria-label：446 files / 5052 tests，覆盖率 99.92 / 93.31
- fix/toast-expand：446 files / 5045 tests，覆盖率 99.92 / 93.29

positioner 每个分支均为 14 files / 215 tests。临时的 verify/audit-batch-1 与 backup tag 已删除，避免误开一个包含多件事的 PR。

### 第二批（2026-11-25，已合并）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|---|
| P1-11 DropdownMenu 忽略 cancel | 已合并 | fix/dropdown-menu-cancel / 90ad842 | #129 / automerge, fix | 先回调并检查 isCanceled，再落状态；受控未采纳时不抢焦点 |
| P1-13 RadioGroup disabled 导航 | 已合并 | fix/radio-group-keyboard / 1eb68b6 | #130 / automerge, fix | 过滤 disabled、roving tabindex、RTL 映射、Space/Enter 走原生 click |
| P1-17 positioner 残留 middlewareData | 已合并 | fix/positioner-reset-middleware / 044dc9a | #128 / automerge, fix | 元素缺失时清空 middlewareData，避免 Tooltip/HoverCard 死锁 |

第二批逐支全量门禁：

- positioner：446 files / 5054 tests（99.92 / 93.31）；positioner 216 tests
- dropdown：446 files / 5055 tests（99.92 / 93.32）；positioner 215 tests
- radio：446 files / 5061 tests（99.92 / 93.34）；positioner 215 tests

四支均通过 bun run check、check:branches、build:positioner、build、check:build。

PR：#131 fix(carousel): honor visible slides in aria-hidden；#132 fix(sidebar): respect controlled open state；#133 fix(popover): preserve outside pointer events and nested layers；#134 fix(sidebar): make isMobile reactive across breakpoints。四个 PR 均带 automerge、fix 标签，CI 通过后已自动合并。

### 第四批（2026-11-25，已合并）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P1-7 Drawer 外部点击误判 Portal 浮层 | 已合并 | fix/drawer-outside-floating / f7fed5c | #136 / automerge, fix | 识别 Select/Menu/Popover/Dialog 等嵌套层，不再关掉整个 Drawer |
| P1-8 Dialog/Sheet 退场无兜底 | 已合并 | fix/dialog-exit-fallback / 0045483 | #135 / automerge, fix | surface 300ms 兜底 + target 校验；overlay 不再负责卸载 |
| P1-15 ImagePreload SSR 崩溃 | 已合并 | fix/image-preload-ssr / 217e305 | #137 / automerge, fix | 先解析 head；无 document 时返回 null；清理已失效的 UNREACHABLE 条目 |

第四批逐支验证：

- dialog：446 files / 5069 tests（99.92 / 93.36）；positioner 216 tests
- drawer：446 files / 5070 tests（99.92 / 93.36）；positioner 216 tests
- image：446 files / 5067 tests（99.92 / 93.38）；positioner 216 tests

三支均通过 bun run check、check:branches、build:positioner、build、check:build。

PR：#135 fix(dialog): add an exit fallback and let only the surface unmount；#136 fix(drawer): keep open when interacting with nested portals；#137 fix(image): make ImagePreload safe during SSR。三个 PR 均带 automerge、fix 标签，CI 通过后已自动合并。

### 第五批（2026-11-25，Combobox）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P1-4 分组模式键盘操作组对象 | 已合并 | fix/combobox-flat-items / ba13b83 | #138 / automerge, fix | flatItems 展开叶子项；filteredItems 过滤叶子 |
| P1-5 ChipsInput 缺 combobox 语义 | 已合并 | fix/combobox-chips-input / a90b53a | #139 / automerge, fix | 共用 keyboard hook；补 role/aria/↑↓/Home/End/Enter/Escape |

逐支验证：

- flat：446 files / 5077 tests（99.92 / 93.39）；positioner 216 tests
- chips：446 files / 5083 tests（99.93 / 93.41）；positioner 216 tests

两支均通过 check、check:branches、build:positioner、build、check:build（chips 在 rebase 后重跑）。

PR：#138 fix(combobox): navigate grouped items as flat leaves；#139 fix(combobox): add combobox semantics to chips input。两个 PR 均带 automerge、fix 标签，CI 通过后已自动合并。

### 第六批（2026-11-25，Escape 层栈与 SSR 打包）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P1-14 Escape 一次关整叠 | 已合并 | fix/escape-layer-stack / e28d9b9 | #140 / automerge, fix | useEscapeLayer 只让栈顶处理；Dialog/Drawer/Popover/Select/Menu 接入 |
| P1-16 SSR 包 import 崩溃 | 已合并 | chore/ssr-server-build / 375cd30 | #141 / automerge, feature | solidPlugin ssr 产物到 dist/server；exports 增加 node 条件 |

验证：

- escape：447 files / 5089 tests（99.93 / 93.40）；positioner 216 tests
- SSR：447 files / 5089 tests（99.93 / 93.40）；positioner 216 tests；node import @neut/ui 得到 341 exports

两支均通过 check、check:branches、build:positioner、build、check:build。

PR：#140 fix(layers): let only the top floating layer handle Escape；#141 feat(build): ship SSR server output and node export conditions。两个 PR 均带 automerge 标签（#140 为 fix，#141 为 feature），CI 通过后已自动合并。

### 第七批（2026-11-25，P2 无障碍/样式）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.4-4/5 ScrollArea aria-controls/隐藏 Tab | 已合并 | fix/scroll-area-aria / d09dcfd | #142 / automerge, fix | viewport 生成唯一 id；不可滚动时 aria-hidden + tabindex=-1 |
| P2 4.5-7 Separator 缺 role | 已合并 | fix/separator-role / 0c54e92 | #143 / automerge, fix | 默认 role=separator/aria-orientation；decorative 退出无障碍树 |
| P2 4.4-6 cn-rtl-flip 缺失 | 已合并 | fix/rtl-flip-utility / e09a08e | #144 / automerge, fix | 补 RTL 镜像 CSS 工具类 |

验证：

- scroll：447 files / 5091 tests（99.93 / 93.41）
- separator：448 files / 5093 tests（99.93 / 93.41）
- rtl：447 files / 5089 tests（99.93 / 93.40）

三支均通过 check、check:branches、build:positioner、build、check:build。

PR：#142 fix(scroll-area): link scrollbars to their viewport and hide idle ones；#143 fix(separator): expose separator semantics and a decorative mode；#144 fix(styles): add the missing cn-rtl-flip utility。三个 PR 均带 automerge、fix 标签，CI 通过后已自动合并。

### 第八批（2026-11-25，P2 ARIA 关联）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.3-1 Select listbox 悬空 id | 已合并 | fix/select-listbox-a11y / d2cf837 | #145 / automerge, fix | contentId 落到 listbox；triggerId 提供 aria-labelledby |
| P2 4.1-2 Dialog Title id 不清理 | 已合并 | fix/dialog-title-id-cleanup / a5614ab | #146 / automerge, fix | 条件卸载 Title/Description 时清空 surface 的 aria 关联 |

验证：

- select：448 files / 5096 tests（99.93 / 93.41）
- dialog：448 files / 5096 tests（99.93 / 93.41）

两支均通过 check、check:branches、build:positioner、build、check:build。

PR：#145 fix(select): attach the listbox id and name it from the trigger；#146 fix(dialog): clear title/description ids when they unmount。两个 PR 均带 automerge、fix 标签，CI 通过后已自动合并。

### 第九批（2026-11-26，P2 Tooltip）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.1-11 Tooltip 默认延迟 0 | 已合并 | fix/tooltip-open-delay / 7ffdc97 | #147 / automerge, fix | Tooltip/Provider 统一 700ms；commit 去重 |
| P2 4.1-13 内容 hover 被覆盖 | 已合并 | fix/tooltip-content-events / 4de14d9 | #148 / automerge, fix | callEventHandler 串联；补 data-slot |

验证：

- delay：448 files / 5099 tests（99.93 / 93.42）
- events：448 files / 5098 tests（99.93 / 93.41）

两支均通过 check、check:branches、build:positioner、build、check:build。

PR：#147 fix(tooltip): align the default open delay to 700ms；#148 fix(tooltip): keep internal hover behavior when callers pass handlers。两个 PR 均带 automerge、fix 标签，CI 通过后已自动合并。

### 第十批（2026-11-26，P2 Combobox）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.3-7/8/9/10 option id/disabled/高亮/Tab | 已合并 | fix/combobox-option-identity / 8b00859 | #149 / automerge, fix | 唯一 option id；disabled 跳过；过滤/关闭重置；tabIndex=-1 |

验证：

- combobox：448 files / 5103 tests（99.93 / 93.42）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#149 fix(combobox): give options stable ids and skip disabled items。automerge、fix 标签，CI 通过后已自动合并。

### 第十一批（2026-11-26，P2 Combobox 列表反馈）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.3-11/12 列表滚动/空态 | 已合并 | fix/combobox-list-feedback / 11e4ce2 | #150 / automerge, fix | activeIndex 变化 scrollIntoView；Empty 按 filteredItems 显示 |

验证：

- combobox：448 files / 5106 tests（99.93 / 93.42）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#150 fix(combobox): wire the empty state and scroll the active option。automerge、fix 标签，CI 通过后已自动合并。

### 第十二批（2026-11-26，P2 Select/Switch）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.3-2 Select ArrowUp 边界 | 已合并 | fix/select-keyboard-boundary / cf77ae8 | #151 / automerge, fix | 无高亮 ArrowUp 从最后可用项开始；Enter 校验 enabled |
| P2 4.2-2 Switch 表单字段 | 已合并 | fix/switch-form-value / 9010fc7 | #152 / automerge, fix | name/value 落到隐藏 checkbox，进入 FormData |

验证：

- select：448 files / 5107 tests（99.93 / 93.43）
- switch：448 files / 5107 tests（99.93 / 93.42）

两支均通过 check、check:branches、build:positioner、build、check:build。

PR：#151 fix(select): start ArrowUp at the last enabled option；#152 fix(switch): submit name/value through the native checkbox。两个 PR 均带 automerge、fix 标签，CI 通过后已自动合并。

### 第十三批（2026-11-26，P2 ContextMenu typeahead）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.1-19 typeahead 不重置/不循环 | 已合并 | fix/context-menu-typeahead / 60c88e8 | #153 / automerge, fix | 关闭 reset；从 active 之后匹配；重复字母循环 |

验证：

- context-menu：448 files / 5110 tests（99.93 / 93.45）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#153 fix(context-menu): reset and cycle typeahead matches。automerge、fix 标签，CI 通过后已自动合并。

### 第十四批（2026-11-26，P2 ContextMenu 子菜单 cancel）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.1-16 子菜单 cancel 后仍清父登记 | 已合并 | fix/context-submenu-cancel / da63f5b | #154 / automerge, fix | closeSubmenu 接受 false 后直接返回；保留兄弟互斥顺序 |

验证：

- context-menu：448 files / 5111 tests（99.93 / 93.45）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#154 fix(context-menu): honor cancel before submenu side effects。automerge、fix 标签，CI 通过后已自动合并。

### 第十五批（2026-11-26，P2 Select 注册表）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.3-3 SelectItem 注册快照过期 | 已合并 | fix/select-item-registry / 068bf4f | #155 / automerge, fix | createEffect 重新登记 label/disabled；SelectValue 跟随 |

验证：

- select：448 files / 5112 tests（99.93 / 93.45）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#155 fix(select): keep item registry in sync with reactive props。automerge、fix 标签，CI 通过后已自动合并。

### 第十六批（2026-11-26，P2 RadioGroup 表单）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.2-5 RadioGroup 不进表单 | 已合并 | fix/radio-group-form-value / 2cd8d87 | #156 / automerge, fix | 组内单个 hidden input 携带 name+选中值 |

验证：

- radio-group：448 files / 5114 tests（99.93 / 93.45）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#156 fix(radio-group): submit the selected value through a hidden input。automerge、fix 标签，CI 通过后已自动合并。

### 第十七批（2026-11-26，P2 Accordion props）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.2-9/10 Accordion disabled/loopFocus 未接线 | 已合并 | fix/accordion-disabled-loop / 8180472 | #157 / automerge, fix | 根 disabled 下传；loopFocus=false 边界停住；item onOpenChange |

验证：

- accordion：448 files / 5117 tests（99.93 / 93.45）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#157 fix(accordion): wire disabled, loopFocus and item onOpenChange。automerge、fix 标签，CI 通过后已自动合并。

### 第十八批（2026-11-26，P2 Checkbox indeterminate）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.2-8 Checkbox 缺 indeterminate | 已合并 | fix/checkbox-indeterminate / bd3fb15 | #158 / automerge, fix | aria-checked=mixed；同步 input.indeterminate；受控不再写内部值 |

验证：

- checkbox：448 files / 5119 tests（99.93 / 93.45）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#158 fix(checkbox): support indeterminate and sync it to the native input。automerge、fix 标签，CI 通过后已自动合并。

### 第十九批（2026-11-26，P2 HoverCard）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.1-14/15 content hover 被覆盖/回调重复 | 已合并 | fix/hover-card-events / 1a60810 | #159 / automerge, fix | callEventHandler 串联；commit 去重 |

验证：

- hover-card：448 files / 5122 tests（99.93 / 93.46）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#159 fix(hover-card): keep content hover handlers and dedupe open callbacks。automerge、fix 标签，CI 通过后已自动合并。

### 第二十批（2026-11-26，P2 Input defaultValue）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.2-6 Input defaultValue/form.reset | 已合并 | fix/input-uncontrolled-defaults / 43194a5 | #160 / automerge, fix | 非受控写原生 defaultValue；受控才写 value；合并 ref |

验证：

- input：448 files / 5123 tests（99.93 / 93.46）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#160 fix(input): honor defaultValue and native form reset。automerge、fix 标签，CI 通过后已自动合并。

### 第二十一批（2026-11-26，P2 Input number 中间态）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.2-6 number 空串→0/负数难输入 | 已合并 | fix/input-number-parsing / 185a156 | #161 / automerge, fix | 跳过空串/符号/小数点等中间态；合法数字才回调 |

验证：

- input：448 files / 5124 tests（99.93 / 93.48）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#161 fix(input): skip intermediate number states instead of coercing to 0。automerge、fix 标签，CI 通过后已自动合并。

### 第二十二批（2026-11-26，P2 Accordion 内容挂载）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.2-11/12 keepMounted/hiddenUntilFound 空实现 | 已合并 | fix/accordion-content-mounting / 5686240 | #162 / automerge, fix | 关闭态保留挂载；hidden=until-found 命令式写入 |

验证：

- accordion：448 files / 5127 tests（99.93 / 93.50）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#162 fix(accordion): honor keepMounted and hiddenUntilFound。automerge、fix 标签，CI 通过后已自动合并。

### 第二十三批（2026-11-26，P2 Dialog ChangeEventDetails）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.1-5 Dialog/AlertDialog onOpenChange 无 details | 已合并 | fix/dialog-change-details / 153aec2 | #163 / automerge, fix | 补齐 reason/event/cancel；trigger/overlay/Escape/close 全路径 |

验证：

- dialog/alert-dialog/sheet：448 files / 5129 tests（99.93 / 93.50）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#163 fix(dialog): add ChangeEventDetails and cancel to onOpenChange。automerge、fix 标签，CI 通过后已自动合并。

### 第二十四批（2026-11-26，P2 ContextMenu 无锚点）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.1-15 无 anchor 仍渲染/抢焦点/锁滚动 | 已合并 | fix/context-menu-anchor-guard / d3abfd4 | #164 / automerge, fix | 无鼠标坐标回退 trigger 中心；无 trigger 不渲染；锁滚动要求 anchor |

验证：

- context-menu：448 files / 5131 tests（99.93 / 93.51）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#164 fix(context-menu): fall back to the trigger center when no pointer anchor exists。automerge、fix 标签，CI 通过后已自动合并。

### 第二十五批（2026-11-26，P2 菜单 Checkable cancel）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.1-17 Checkbox/Radio 项忽略 cancel | 已合并 | fix/menu-checkable-cancel / a1c2254 | #165 / automerge, fix | 先回调后落状态；radio setValue 返回 bool；cancel 不切换/不关闭 |

验证：

- context-menu/dropdown-menu：448 files / 5135 tests（99.93 / 93.52）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#165 fix(menu): honor cancel in checkbox and radio menu items。automerge、fix 标签，CI 通过后已自动合并。

### 第二十六批（2026-11-26，P2 Slider RTL）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.4-3 Slider RTL/方向键 | 已合并 | fix/slider-rtl / 7fbc04a | #166 / automerge, fix | 新增 dir；逻辑 inset-s 定位；指针/键盘 RTL 镜像 |

验证：

- slider：448 files / 5138 tests（99.93 / 93.53）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#166 fix(slider): support RTL pointer and keyboard direction。automerge、fix 标签，CI 通过后已自动合并。

### 第二十七批（2026-11-26，P2 DropdownMenu ArrowUp）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P2 4.1-21 ArrowUp 打开落到第一项 | 已合并 | fix/dropdown-menu-arrowup / deb14dc | #167 / automerge, fix | openWithHighlight；ArrowUp → last；关闭清 pending |

验证：

- dropdown-menu：448 files / 5141 tests（99.93 / 93.55）；positioner 216 tests

通过 check、check:branches、build:positioner、build、check:build。

PR：#167 fix(dropdown-menu): highlight the last item when opened with ArrowUp。automerge、fix 标签，CI 通过后已自动合并。

PR：#128 fix(positioner): clear middleware data when elements unmount；#129 fix(dropdown-menu): honor onOpenChange cancellation；#130 fix(radio-group): skip disabled items and add roving tab index。三个 PR 均带 automerge、fix 标签，CI 通过后已自动合并。

### 第二十八批（2026-11-29，P2 浮层/展示/表单契约）

> 状态：**已修复（本地分支 feat/solid-2-native，待 PR）**。本批从 P2 明细中优先挑出"行为明确、可回归测试"的条目。

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.1-4 DialogSurface rAF 抢焦点 | 已修复 | 9024dd6 | 内容已聚焦或存在 autofocus 时不再 focus surface；补集成用例 |
| P2 4.1-5 DialogClose 覆盖用户 class/aria-label | 已修复 | 9024dd6 | icon-only 分支合并 `merged.class` 与 `merged["aria-label"]` |
| P2 4.1-28 AlertDialog Action/Cancel 不兼容 bound handler | 已修复 | 9024dd6 | 改用 `callEventHandler`；补数组形式 handler 用例 |
| P2 4.5-1 AvatarImage 失败后不复位 | 已修复 | 717dc15 | `src` 变化时清除失败态；补"坏图换好图"用例 |
| P2 4.5-8 data-table Date 按星期名排序 | 已修复 | 717dc15 | Date 分支按时间戳比较；补用例 |
| P2 4.5-10 Spinner 缺 data-slot | 已修复 | 717dc15 | 补 `data-slot="spinner"`（Attachment 选择器可命中） |
| P2 4.5-12 ItemActions 用 p 包块级内容 | 已修复 | 717dc15 | 改为 div；同步修正旧断言 |
| P2 4.5-13 ButtonGroup 默认无 data-orientation | 已修复 | 717dc15 | 默认 horizontal 同时落到 data-* 与 cva；修正旧断言 |
| P2 4.5-14 AspectRatio 用户 style 覆盖 --ratio | 已修复 | 717dc15 | style 放 spread 之后并保留 `--ratio` |
| P2 4.5-15 Label 拼选择器不转义 | 已修复 | 717dc15 | 用 `CSS.escape`；补引号/反斜杠 id 用例 |
| P2 4.2-13 Collapsible 受控/ARIA/keepMounted | 已修复 | 3891c8c + 本批 | 受控不写内部状态；trigger `aria-controls` + content `id`；本批补 `keepMounted`（根/条目级、关闭时写 `hidden`）与用例 |
| P2 4.2-14 Toggle value 被吞 | 已修复 | 3891c8c | value 透传到原生 button；同步修正旧断言 |
| P2 4.2-16 Slider 部件未导出 | 已修复 | 3891c8c | 导出 SliderControl/Track/Indicator/Thumb |

验证：

- 455 files / 5183 tests（statements/lines 99.8+、branches 92.5+、functions 100）；positioner 14 files / 216 tests
- `bun run check`、`check:branches`、`build`、`check:build`、dev tsc、`vite build ./dev`、dev 静态/交互冒烟全部通过

仍未开始：P2 其余条目与 P3 明细（浮层层栈/焦点陷阱、表单事件详情、Toast/Questionnaire/MessageScroller、positioner 中间件、工程化等）。

### 第二十九批（2026-11-29，P2 边界/键盘/ARIA）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.3-14 Calendar 的 disabled 函数绕过 min/max | 已修复 | e7e5b52 | 边界优先于 disabled 函数；补单测 |
| P2 4.6-7 Questionnaire 用户 onKeyDown 被覆盖 | 已修复 | e7e5b52 | callEventHandler 先执行用户回调；preventDefault 可阻止内部导航 |
| P2 4.6-10 Questionnaire 快捷键未过滤 disabled | 已修复 | e7e5b52 | id 映射跳过已禁用答案；补单测 |
| P2 4.6-14 MessageScrollerButton 覆盖用户 aria-label | 已修复 | e7e5b52 | 默认文案仅在未传 aria-label 时使用 |

验证：

- 455 files / 5187 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三十批（2026-11-29，P2 浮层方向/ARIA/焦点）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.1-7 Popover 逻辑方向未按 dir 映射 | 已修复 | 7583daf | toPopoverPlacement 接收 dir；inline-start/end 按 RTL 映射 |
| P2 4.1-20 菜单 dir 未落到定位器 / 子菜单默认 right | 已修复 | 7583daf | Dropdown/Context 菜单把 dir 传给 positioning 与 popup；子菜单默认 inline-end |
| P2 4.1-22 受控 open 外部置 false 时焦点丢 body | 已修复 | 7583daf | 根监听 open true→false，焦点在 body 时还给触发器；finalFocus=false 可关闭 |
| P2 4.1-26 菜单缺 aria-labelledby/orientation/disabled | 已修复 | 7583daf | 生成稳定 trigger id；popup 补 aria-labelledby/aria-orientation/aria-disabled |
| P2 4.1-8 Drawer 无 trigger / 动画被覆盖时焦点丢失 | 部分修复 | 7583daf | 记录打开前 activeElement 作为兜底；transitionend 与外部关闭路径共用 |

验证：

- 456 files / 5203 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三十一批（2026-11-29，P2 Popover Presence/modal）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.1-6 Popover 同步卸载 / data-closed 死代码 / modal 未实现 | 已修复 | 8bdd96f | 抽取通用 usePresence；关闭保留挂载等 animationend/300ms；modal 聚焦内容 + Tab 循环 + 关闭还原焦点；动画状态跟 open 而非 hide |
| 复用整理 | 已完成 | 8bdd96f | Tooltip 的 usePresence 改为 ~/hooks 通用实现，行为与既有测试不变 |

验证：

- 456 files / 5208 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三十二批（2026-11-29，P2 菜单 Presence/hide/焦点）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.1-24 ContextMenu 同步卸载、data-closed 死代码 | 已修复 | bbffbcc | 复用 usePresence；无 CSS 动画时立即卸载，有动画时等 animationend 并补 data-closed |
| P2 4.1-23 菜单未消费 hide middleware | 已修复 | bbffbcc | Dropdown 定位层消费 referenceHidden 隐藏自身；ContextMenu 虚拟锚点不误伤 |
| P2 4.1-22 补充 | 已修复 | bbffbcc | 关闭中的菜单内容不算"外部焦点目标"，焦点仍还给触发器 |
| 通用 Presence | 已增强 | bbffbcc | skipWhenNoAnimation 选项：jsdom/禁用动画时不等 300ms 兜底 |

验证：

- 456 files / 5211 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三十三批（2026-11-29，P2 焦点与键盘收尾）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.1-9 modal Drawer 无 Tab 焦点陷阱 | 已修复 | e44b611 | 抽取 useFocusTrap；modal Drawer 在面板内 Tab/Shift+Tab 循环；非 modal 不拦截 |
| P2 4.1-10 HoverCard 内容不可聚焦 / blur 立即关闭 | 已修复 | e44b611 | content tabindex=-1；blur 到内容内链接保持打开；补默认可访问名 / aria-labelledby 覆盖 |
| P2 4.1-27 Popover/Select 关闭不还焦 | 已修复 | e44b611 | 关闭时焦点落 body（Escape/程序化）则还给触发器；外部点击目标不抢焦 |
| P2 4.1-10 复用整理 | 已完成 | e44b611 | Dialog 的 useDialogFocus 改为 useFocusTrap 包装，Drawer 共用 Tab 循环算法 |

验证：

- 456 files / 5219 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三十四批（2026-11-29，P2 子菜单互斥/Portal）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.1-18 受控/defaultOpen 子菜单不参与兄弟互斥 | 已修复 | f87b982 | 外部打开的子菜单补登记到父浮层；已登记兄弟以 sibling-open 关闭；补 defaultOpen 集成用例 |
| P2 4.1-25 DropdownMenuPortal 多余 wrapper / 不能指定容器 | 已修复 | f87b982 | Portal 不再渲染 wrapper DOM，改为通过 context 把 container 传给 Content；Content/SubContent 的 Portal 使用该容器 |

验证：

- 456 files / 5221 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三十五批（2026-11-29，P2 表单契约）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.2-1 Checkbox 受控 DOM 已翻转 | 已修复 | 6993e31 | 父级不采纳 checked 时把隐藏 input 复位，FormData 不再误提交 "on" |
| P2 4.2-4 NumberInput cancel 后仍写文本 | 已修复 | 6993e31 | commit/commitClamped 返回是否接受；cancel 不清编辑中的草稿 |
| P2 4.2-8 Switch/Slider/InputGroup 用户事件与 style 被覆盖 | 已修复 | 6993e31 | Switch onClick、SliderThumb/Control 的 pointer/key/focus、SliderIndicator style、InputGroupAddon onClick 均改为先用户后内部 / 合并 style |
| P2 4.2-15 data-checked 语义统一 | 待开始 | — | 存在性语义需要同步改 Checkbox/Switch/RadioGroupItem/ToggleGroupItem 与相关测试，单独一批做 |

验证：

- 456 files / 5230 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三十六批（2026-11-29，P2 data-checked/类型）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.2-15 data-checked 语义分裂 | 已修复 | 7f48695 | Checkbox/Switch/Indicator 改为 data-checked / data-unchecked presence；样式选择器同步迁移；RadioGroupItem 补 data-unchecked |
| P2 4.2-16 CheckboxIndicatorProps 与实现不符 | 已修复 | 7f48695 | 类型收敛为 checked + class，并从 checkbox/CheckboxIndicator 出口导出 |
| P2 4.2-17 RadioGroupItem 的 any 兜底 | 已修复 | 7f48695 + ed6d181 | RadioGroupItemProps 改为原生 button 属性交集；其余菜单/表单类型的 any 已在 P3-2（ed6d181）统一收敛，noExplicitAny 现已生效 |

> 本批含视觉选择器变更，提交使用 breaking 标记：Custom 样式若直接使用 > `data-[checked=true]` 需改为 `data-checked:` / `data-unchecked:`。

验证：

- 457 files / 5233 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三十七批（2026-11-29，P2 ChangeEventDetails 统一）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.2-7 Checkbox 无 details、回调名分裂 | 已修复 | 8ff2fd4 | `onChange` 更名 `onCheckedChange(checked, details)`；cancel 阻止状态与 DOM 翻转 |
| P2 4.2-7 Switch 无 details | 已修复 | 8ff2fd4 | `onCheckedChange(checked, details)`；reason=press/keyboard；cancel 不落状态 |
| P2 4.2-7 Toggle 无 details | 已修复 | 8ff2fd4 | `onPressedChange(pressed, details)`；reason=press；cancel 不落状态 |
| P2 4.2-7 Slider/RadioGroup | 待开始 | — | 拖拽/键盘 reason 与 cancel 语义，单独一批做 |

> Breaking：Checkbox 的 `onChange` 已移除；调用方改用 `onCheckedChange`。
> 所有事件类回调第二参现在都是 ChangeEventDetails。

验证：

- 457 files / 5239 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三十八批（2026-11-29，P2 ChangeEventDetails 收尾）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.2-7 Slider 无 details | 已修复 | e5c1ebd | `onValueChange(value, details)`；reason=drag/keyboard；cancel 不落内部值 |
| P2 4.2-7 RadioGroup 无 details | 已修复 | e5c1ebd | `onValueChange(value, details)`；reason=item-press/keyboard；cancel 不落内部值 |
| P2 4.2-7 全族统一 | 已完成 | 8ff2fd4 + e5c1ebd | Checkbox/Switch/Toggle/Slider/RadioGroup 的事件回调第二参均为 ChangeEventDetails |

> Breaking：上述组件的 `onValueChange` / `onCheckedChange` / `onPressedChange`
> 现在都传第二个 `details` 参数；忽略多余参数的旧写法仍然可用。

验证：

- 457 files / 5242 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三十九批（2026-11-29，P2 菜单类型清理）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.2-17 菜单系列 any 兜底 | 已修复 | eb15772 | ContextMenu/DropdownMenu 的 Item、Checkbox/RadioItem、Content/SubContent、Label/Group/Separator/Shortcut/SubTrigger 改用 HTMLAttributes + 显式字段 |
| P2 4.2-17 RadioGroup value | 已修复 | eb15772 | 菜单 RadioGroup 的 value/defaultValue/onValueChange 由 any 收紧为 string |
| P2 4.2-17 Select 系列 | 待开始 | — | SelectContent/SelectItem 仍有 [key:string]:any，归入 P2 4.3 一起处理 |

> Breaking：菜单 RadioGroup/RadioItem 的 value 从 any 收紧为 string；自定义属性
> 现在受原生 HTMLAttributes 约束。

验证：

- 457 files / 5242 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第四十批（2026-11-29，P2 4.3 Select）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.3-4 选中项对齐未校验注册表 | 已修复 | 17b16d7 | value 存在但选项未注册时不再走 item-align，退回 size/flip 定位，避免面板溢出 |
| P2 4.3-5 SelectGroup li 结构 / SelectValue 缺 slot | 已修复 | 17b16d7 | SelectGroup 改 role=group 的 div；SelectValue 补 data-slot="select-value" |
| P2 4.3-6 根 disabled 仍可操作 | 已修复 | 17b16d7 | Content 方向键/Enter/Escape、Item 点击与 hover 高亮在 ctx.disabled() 时全部失效 |
| P2 4.3 Select 类型 any | 待开始 | — | SelectContent/SelectItem 仍有 any，留待类型批次 |

验证：

- 457 files / 5243 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第四十一批（2026-11-29，P2 4.3 Combobox）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.3-13 autoHighlight 未接线 | 已修复 | c35a5b5 | 打开/过滤结果变化时自动高亮第一个可用项；空结果不设置 activedescendant |
| P2 4.3-13 --anchor-width / --transform-origin 无赋值 | 已修复 | c35a5b5 | Content 外层 style 输出两个变量，内层 w-(--anchor-width)/origin-(--transform-origin) 生效 |
| P2 4.3-13 data-chips 未接线 | 已修复 | c35a5b5 | multiple（chips）模式 Content 输出 data-chips |
| P2 4.3-13 useComboboxAnchor 文档与实现不符 | 已修复 | c35a5b5 | 文档改为返回 [anchor, setAnchor] 信号对（保持现有 API） |

验证：

- 457 files / 5248 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第四十二批（2026-11-30，P2 4.3 Calendar/TimePicker）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.3-15 日期渲染重复构造 Intl | 已修复 | fd12120 | Calendar 按 locale+options 缓存 Intl.DateTimeFormat；日期/月名/星期共用缓存 |
| P2 4.3-17 TimePicker 列名/占位符硬编码英文 | 已修复 | fd12120 | 列名走 Intl.DisplayNames；默认占位符按 locale 本地化；未知 locale 回退英文 |
| P2 4.3-18 TimePicker rAF 未取消 | 已确认已修复 | — | 现有实现用 ref cleanup 返回 cancelAnimationFrame，并有用例覆盖；本批无需改动 |

验证：

- 457 files / 5252 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第四十三批（2026-11-30，P2 4.3 收尾 + 4.4 边角）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.3 SelectContent/SelectItem any | 已修复 | a078e97 | 改用 HTMLAttributes + 显式字段，拼错属性不再静默通过 |
| P2 4.4-1 Tabs/Accordion 强制 dir=ltr | 已修复 | a078e97 | 默认不再输出 dir（继承外层）；Tabs 内部键盘 dir 回退 auto；显式传入仍生效 |
| P2 4.4-10 SidebarMenuBadge 默认尺寸不命中 | 已修复 | a078e97 | peer-data-[size=default] 改为 md |
| P2 4.4-11 BreadcrumbPage 禁用链接仍可 Tab | 已修复 | a078e97 | 移除 tabindex=0 |
| P2 4.4-12 PaginationLink page=0 渲染空按钮 | 已修复 | a078e97 | icon 用 page !== undefined 判断，0 正常显示 |

验证：

- 457 files / 5252 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第四十四批（2026-11-30，P2 4.4 Resizable/Carousel）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.4-3 Resizable 拖拽收尾不完整 | 已修复 | 34a413c | pointerup/pointercancel/lostpointercapture 统一 finish；dispose 拖拽中也复位 dragging；全局 cursor/user-select 不再残留 |
| P2 4.4-7 Carousel 键盘劫持输入框 | 已修复 | 34a413c | 忽略 input/textarea/select/contenteditable、非 HTMLElement 目标与 defaultPrevented |
| P2 4.4-8 Carousel autoPlay 快照/无法暂停 | 已修复 | 34a413c | enabled/interval 改为响应式；hover/focus/页面隐藏/prefers-reduced-motion 暂停，离开恢复 |

验证：

- 457 files / 5268 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第四十五批（2026-11-30，P2 4.4 收尾）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.4-2 Tabs 注册表是挂载期快照 | 已修复 | 14f1e13 | TriggerEntry.value 改为 accessor；注册/注销按 entry 身份；triggerId 随 value 重登记 |
| P2 4.4-9 CarouselDots tablist 语义不完整 | 已修复 | 676f61d | 改为 role=group 下的普通按钮，当前项用 aria-current=true；不再输出半套 tab/tabpanel 语义 |

说明：activateOnFocus 经核查已通过 TabsList context getter 响应式读取，无需改动。

验证：

- 457 files / 5269 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第四十六批（2026-11-30，P2 4.5 展示/数据）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.5-2 Avatar 首帧图片与 fallback 重影 | 已缓解 | ccdb38e | 根元素 overflow-hidden，溢出不再撑开容器；彻底消除需渲染期推导 imagePresent |
| P2 4.5-9 DataTable 空表 pageCount=1 | 已修复 | 4f29a27 | pageCount 允许 0；页码收敛与 setPageIndex 上界统一，空表不再死循环 |
| P2 4.5-11 Progress 字面量 x / 未导出部件 / ml-auto | 已修复 | db6e29e | 移除 sr-only 播报 span；导出 ProgressTrack/ProgressIndicator；ml-auto→ms-auto |

验证：

- 457 files / 5270 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第四十七批（2026-11-30，P2 4.5 Image）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.5-3 ImagePreload 非响应式/不清理 | 已修复 | bb4b442 | 改为响应式 effect 同步 head；src/srcSet 变化移除旧 link；已有 key 不重复注入也不误删 |
| P2 4.5-5 onLoadingComplete 废弃提示不可达 | 已修复 | ec3f820 | 改传显式 hasOnLoadingComplete，不再依赖 omit 后永远不含该 key 的 otherKeys |
| P2 4.5-6 dev-checks 相对 src 报错/无界增长/observer 残留 | 已修复 | ec3f820 | 相对 src 静默回退；LCP 记录上限 100；注册 HMR 清理断开 observer |

验证：

- 457 files / 5273 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第四十八批（2026-11-30，P2 4.5 收尾）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.5-4 getImgProps 在 memo 里跑副作用 | 已修复 | 4af3bc1 | memo 只依赖 props/config；加载状态翻转时由 applyImageLoadState 用 meta.state 只重算样式，不再重复 loader/dev 校验/LCP 登记 |

验证：

- 457 files / 5274 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

至此 P2 4.5 除 4.5-2（Avatar 首帧重影仅 overflow-hidden 缓解）外全部修复。

### 第四十九批（2026-11-30，P2 4.6 Toast）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.6-1 常驻判定只看 toast 级 duration | 已修复 | 955689c | 先解析最终 delay（含 Toaster 兜底）再判 !isFinite/<=0；Infinity/0 对两层都常驻 |
| P2 4.6-2 toast.promise 返回值断言成 string | 已修复 | 955689c | 返回 string | undefined；无 loading 时调用方不会拿到假 id |
| P2 4.6-3 autoClose 不暂停 | 已修复 | 955689c | hover/focus/页面隐藏暂停并保存剩余时间，恢复后继续 |
| P2 4.6-6 退场 timer 未清理 | 已修复 | 955689c | 退场 setTimeout 保存并在卸载时 clear，避免卸载后写 store |

验证：

- 457 files / 5281 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第五十批（2026-11-30，P2 4.6 Questionnaire）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.6-8 用 defaultPrevented 当取消信号 | 已修复 | 405b3b4 | onChange 增加 details.cancel()；兼容仍被 preventDefault 的合成事件，真实 change 用显式取消 |
| P2 4.6-9 form.reset 后受控 input 不同步 | 已修复 | 405b3b4 | reset 时把 DOM value 拉回受控值；input 未注册时安全跳过 |
| P2 4.6-11 文档承诺 Esc 但未实现 | 已修复 | 405b3b4 | 输入控件内 Esc blur + preventDefault；非输入目标不处理 |

验证：

- 457 files / 5286 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第五十一批（2026-11-30，P2 4.6 MessageScroller）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.6-12 新锚点无条件 scrollToElement | 已修复 | 5c467b3 | autoScroll 开启时仅在实时边缘或未往上翻时跟随；用户翻历史不被新回合拉走 |
| P2 4.6-13 键盘激活后无条件 blur | 已修复 | 5c467b3 | 仅鼠标点击（detail > 0）失焦；键盘激活保留焦点，方向键/PageDown 继续滚动视口 |
| P2 4.6-15 RTL 下按钮偏离中心 | 已修复 | 5c467b3 | 移除与 left-1/2 + -translate-x-1/2 冲突的 rtl:translate-x-1/2 |

验证：

- 457 files / 5289 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第五十二批（2026-11-30，P2 4.6 Toast 收尾）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.6-4 ToastOptions/Toaster 大量 props 未接线 | 已修复 | fefe51c | style/classes/descriptionClass/actionButtonStyle/cancelButtonStyle、Toaster.class/invert 全部接线；swipeDirections 实现滑动关闭（默认按位置推导，dismissible/loading 不参与） |
| P2 4.6-5 getHistory 与 getToasts 同义 | 已修复 | fefe51c | getHistory 改为已移除 toast 记录（新→旧，上限 20），新增 clearHistory |

验证：

- 457 files / 5314 tests；positioner 14 files / 216 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第五十三批（2026-11-30，P2 4.7 Positioner）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.7-1 size 可用空间不看 placement | 已修复 | faa3235 | 按最终 side 计算：top 用浮层底边到边界上沿、left 用浮层右边到边界左沿；bottom/right 语义不变 |
| P2 4.7-4 hide 不检查裁剪祖先 | 已修复 | faa3235 | referenceHidden 与所有 overflow 祖先求交集；虚拟锚点用 contextElement；被滚动容器裁掉后浮层不再悬空 |

验证：

- 457 files / 5315 tests；positioner 14 files / 225 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第五十四批（2026-11-30，P2 4.7 Positioner 续）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.7-2 containingBlockOffset 坐标系/padding-box/漏 html | 已修复 | 6d828bd | 按 strategy 换算（absolute 补页面滚动）、用祖先 padding-box 扣边框、查找链包含 html |
| P2 4.7-3 flip 候选溢出不含 offset | 已修复 | 6d828bd | offset 把 mainAxis/crossAxis 写进 data；flip 对当前与候选叠加同一套偏移后再比较，不再翻到更差一侧 |

验证：

- 457 files / 5315 tests；positioner 14 files / 230 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第五十五批（2026-11-30，P2 4.7 RTL）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.7-6 RTL 只映射 side 不映射 align | 已修复 | 108b3c7 | toPlacement 在 rtl 时把 top/bottom 的 start/end 互换为物理对齐；左右摆放的纵向 align 不受影响 |
| P2 4.7-6 getTransformOrigin 不感知 dir | 已修复 | 108b3c7 | placement 已是物理方向，origin 由映射后的物理 align 算出；补 RTL origin 用例 |

验证：

- 457 files / 5316 tests；positioner 14 files / 234 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第五十六批（2026-11-30，P2 4.7 shift）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.7-5 shift 轴语义与 upstream 相反 | 已修复 | 9133ce3 | mainAxis/crossAxis 按 placement 推导：top/bottom 主轴 y、left/right 主轴 x；不再固定 y/x |
| P2 4.7-5 limiter 未实现 | 已修复 | 9133ce3 | 新增 limiter：收到平移增量（相对原坐标差值），可返回更小增量限制平移；文档同步 |

验证：

- 457 files / 5316 tests；positioner 14 files / 239 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第五十七批（2026-11-30，P2 4.8 工程化）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.8-1 发布链路用 npm 且两套发布工作流重复 | 已修复 | 224948b | 删除重复的 publish.yaml；bump-new-version 统一 bun install --frozen-lockfile / bun run build，setup-bun 升 v2、缓存 hash 用 bun.lock，发布前跑 check:ci + test:coverage + check:branches |
| P2 4.8-2 CI 的 check 会 --write 且用全局 Biome | 已修复 | 224948b | 新增 check:ci（biome check 不带 --write）；pr-check 改用 check:ci 并移除 biomejs/setup-biome，版本固定为 devDependency |
| P2 4.8-3 脚手架改动时跳过源码受影响测试 | 已修复 | 224948b | test-affected 在两批同时存在时取并集：先跑脚手架引用者，再跑 --changed；要么都过要么失败 |

说明：4.8-4（check-classlist 文件级豁免）对应的脚本已不在仓库中，条目作废。

验证：

- 457 files / 5316 tests；positioner 14 files / 239 tests
- check:ci、check:branches、build、check:build 全部通过；test-affected 用「脚手架 + 源码」双改动 dry-run 验证输出两批运行

### 第五十八批（2026-11-30，P2 4.8 a11y 静态检查 + 文档漂移）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.8-5 biome 关闭键盘/静态交互规则 | 已修复 | 57caadd | 打开 useKeyWithClickEvents 与 noStaticElementInteractions；16 处自定义 ARIA 组件补带原因的 biome-ignore（菜单/选项由容器统一处理键盘，遮罩/滚动条为辅助交互）；tests 目录 override 关闭这两条 |
| P2 4.8-9 文档漂移（抽查） | 已修复 | 57caadd | CarouselDots 语义（group+aria-current）、自动播放暂停条件、offset 参数去掉不存在的 alignmentAxis、Sheet 焦点陷阱现状、Popover modal 注释 |
| P2 4.8-13 部分部件未导出 | 已修复 | 57caadd | 导出 CheckboxIndicator 与 SliderControl/SliderTrack/SliderIndicator/SliderThumb |
| P2 4.4/Accordion 横向键盘缺失 | 已修复 | 57caadd | orientation=horizontal 改用 ArrowLeft/ArrowRight，上下键不再被接管 |

说明：Accordion 的 disabled/loopFocus/hiddenUntilFound/keepMounted、Tooltip openDelay=700 经核对已实现/一致，报告原条目作废。

验证：

- 457 files / 5317 tests；positioner 14 files / 239 tests
- check:ci（Rule 已生效）、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第五十九批（2026-11-30，P2 4.8 打包/配置）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P2 4.8-11 dist/ui.css 无导出、README 走物理路径 | 已修复 | 5c45cf9 | package.json 增加 "./ui.css" export；README/README.zh-CN/docs 改用 @neut/ui/ui.css；check-build-output 校验 ui.css 与 exports 映射 |
| P2 4.8-12 配置文件不在类型检查范围 | 已修复 | 5c45cf9 | 根 tsconfig include 增加 vite/vitest 配置；skipLibCheck 隔离第三方 .d.ts 噪声 |
| P2 4.8-13 start 脚本不可用 | 已修复 | 5c45cf9 | 删除 "start": "vite"（仓库根无 index.html），统一用 bun run dev |

说明：4.8-14（dist 内 positioner 产物与包内 dist 重复）经核查是「根构建内联 positioner」的必要结果，包内 dist 不随包发布，暂不调整；4.8-10（DEV 常量被构建期固化）需要在发布条件下游求值，留待单独设计 dev/source 条件导出。

验证：

- 457 files / 5317 tests；positioner 14 files / 239 tests
- check、check:branches、build、check:build（含 ui.css 校验）、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第六十批（2026-11-30，P3-1 菜单共享核心）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P3-1 ContextMenu/DropdownMenu 的 Item/CheckboxItem/RadioItem/SubTrigger 逐行复制 | 已修复 | 49ab532 | 新增 context-menu.items.ts 提供 4 个共享 hook：注册/高亮、关闭语义、ChangeEventDetails 取消、子菜单悬停与父级联动；8 个组件只保留渲染/样式/data-slot |
| P3-1 DropdownMenuSubTrigger 缺 sibling-open 逻辑 | 已修复 | 49ab532 | 共享 hook 采用 ContextMenu 更完整的逻辑（受控打开的子菜单在父浮层已换项时让位），一份实现两处生效 |

收益：8 个组件合计减少约 490 行重复代码，新增 261 行共享实现；context-menu + dropdown-menu 测试 42 files / 512 tests 全绿。

验证：

- 457 files / 5317 tests；positioner 14 files / 239 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第六十一批（2026-11-30，P3-5~8 死代码与本地化）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P3-5 MakeRequired/TimeoutID 定义未使用 | 已修复 | d369bed | 从 src/types/index.ts 删除 |
| P3-6 getStyleValue 只在公开导出与测试中使用 | 已修复 | d369bed | 删除 src/utils/get-style.ts、导出与对应测试、docs 章节 |
| P3-7 源码目录里的历史重构计划 | 已修复 | d369bed | REFACTOR-PLAN.md 移到 docs/refactors/message-scroller-engine.md，源码引用路径同步 |
| P3-8 硬编码英文无障碍文案 | 已修复（可覆盖） | d369bed | CarouselDots 新增 aria-label / dotLabel；MessageScrollerButton 的 sr-only 与 aria-label 共用解析值；Spinner/Toast/Questionnaire 本就有 aria-label/children/closeButtonAriaLabel 覆盖入口，已在文档写明 |

验证：

- 456 files / 5307 tests（删除 get-style 测试后）；positioner 14 files / 239 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第六十二批（2026-11-30，P3-2 类型收紧）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P3-2 公开源码中的 any（39 处） | 已修复 | ed6d181 | 打开 biome noExplicitAny：MiddlewareData/MiddlewareReturn 的 data 改 unknown 并登记已知键；Combobox/Select 内部值存 unknown；Toast Promise 泛型默认 never；Image/Questionnaire/Pagination/ref 去掉 as any |
| P3-2 Combobox 子组件 render-prop 的 any | 已登记 | ed6d181 | 上下文尚未泛型化，逐行 biome-ignore 并说明；tests 目录关闭该规则（测试脚手架允许 any） |

验证：

- 456 files / 5307 tests；positioner 14 files / 239 tests
- check:ci（noExplicitAny 已生效）、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第六十三批（2026-11-30，P3-4/11）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P3-4 isBeyondTolerance 只有测试引用 | 已修复 | 4868cb5 | createLongPress 的抖动判定改为调用 isBeyondTolerance，真实手势路径复用同一实现 |
| P3-11 Tooltip 缺 data-slot | 已修复 | 4868cb5 | TooltipArrow 补 tooltip-arrow；TooltipTrigger 仅在自定义 component 且调用方未给 slot 时补 tooltip-trigger（默认 Button 保留 button，SidebarMenuButton 这类自带 slot 的不被覆盖） |

验证：

- 456 files / 5310 tests；positioner 14 files / 239 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第六十四批（2026-11-30，P3-3 长函数拆分）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P3-3 getImgProps 过长（约 165 行） | 已修复 | bd609ac | 拆成 resolveImageInputs（合并默认值/布局/静态导入）、applyDevChecks、组装结果三段；入口只保留顺序与 dev 分支 |
| P3-3 handleContentChange 过长（约 130 行） | 已修复 | bd609ac | 首次测量抽 handleFirstMeasure，新锚点处理抽 handleNewAnchorRows；行为与判断顺序不变 |
| P3-3 runDevChecks | 无需改动 | — | 入口已是 ~40 行编排，逐项校验早已拆成 assert*/warn* 函数 |

验证：

- 456 files / 5310 tests；positioner 14 files / 239 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第六十五批（2026-11-30，P3-10 事件处理器顺序）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P3-10 `{...others}` 覆盖内部处理器 | 已修复 | b01c55f | Accordion 根键盘导航、AccordionTrigger 点击、Label 点击转发、ScrollArea hover、ScrollBar track/键盘、SidebarRail 切换：改为先 callEventHandler(user) + preventDefault 短路，再执行内部行为，并把 key 写进 omit |
| P3-10 约定未成文 | 已修复 | b01c55f | AGENTS.md「编码约定 → 事件绑定」补充：组合而非覆盖、preventDefault 语义、omit 与 spread 的配合 |
| P3-10 机械检查 | 暂缓 | — | 纯文本启发式无法区分"已 omit+组合"和"被 spread 覆盖"；按 TESTING 要求以行为测试 + 约定约束为主，避免引入误报脚本 |

补用例：上述组件新增「用户回调与内部行为共存」「用户 preventDefault 时不执行内部行为」两类断言；同步清理 1 条失效的不可达白名单。

验证：

- 456 files / 5321 tests；positioner 14 files / 239 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第六十六批（2026-11-30，P3-12 文档同步复查）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| P3-12 文档 props 与类型/实现漂移 | 复查完成 | 6a6474c | 对 19 份组件文档做「文档内代码标识符 → src 是否存在」与「Props 表 → 类型」双向抽查：近期改动的 Select/Combobox/TimePicker/Toast/Carousel/MessageScroller/Questionnaire/ContextMenu 均无失效引用；发现的缺口集中在 Accordion 没有独立页面 |
| P3-12 Accordion 文档缺失 | 已修复 | 6a6474c | 新增 docs/components/accordion.md：props 表、子部件、横向/纵向键盘（含 loopFocus/Home/End）、keepMounted 与 hiddenUntilFound 语义、ARIA |
| P3-12 AccordionTrigger 缺 data-slot | 已修复 | 6a6474c | button 补 data-slot="accordion-trigger"（与 shadcn 对齐），components.md 清单同步，补断言 |
| P3-12 Toast 历史 API 表述 | 已修复 | 6a6474c | 注明 clearHistory() 与导出的 clearToastHistory() 等价 |

验证：

- 456 files / 5321 tests；positioner 14 files / 239 tests
- check、check:branches、build、check:build、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第六十七批（2026-11-30，P2 4.8-7 测试矩阵）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| 4.8-7 SSR | 已补齐 | c34cff6 | 新增 check-ssr.mjs：Node 条件下 import 全部 63 个 dist/server 入口 + renderToString 渲染 7 个代表性组件，断言 data-slot/ARIA；接入 check:build |
| 4.8-7 嵌套浮层栈 | 已补齐 | c34cff6 | Dialog 内嵌 Select 集成用例：Escape 只关栈顶、再次 Escape 关 Dialog、滚动锁引用计数释放 |
| 4.8-7 RTL / 断点 / reduced-motion / FormData | 已有覆盖 | — | 复查确认：positioner RTL 对齐、Tabs/Accordion/Calendar/Toast 的 dir、Sidebar 断点、useAutoPlay 的 prefers-reduced-motion、Checkbox/Switch/RadioGroup/Questionnaire 的 FormData 均有对应用例；后续新增组件时按 TESTING 清单沿用 |

SSR 冒烟的构建期注意事项：客户端产物在 Node 里 import 会触发 "Client-only API" 报错，必须走
`package.json` 的 `node` 条件（dist/server）；JSX 树里 Provider 的 children 要用 getter 延迟求值，
否则子组件会在上下文建立之前创建。

验证：

- 457 files / 5323 tests；positioner 14 files / 239 tests
- check、check:branches、build、check:build（含 SSR 冒烟）、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第六十八批（2026-11-30，P2 4.8-10 dev 诊断条件导出）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| 4.8-10 消费者 dev 模式拿不到开发期诊断 | 已修复 | 5e54301 | 新增 vite.config.dev.ts 构建 dist/dev（显式 define DEV=true / PROD=false，库构建下仅靠 mode 不够）；package.json 各子路径增加 development 条件，Vite/Webpack dev 模式自动命中 |
| 4.8-10 产物形状无守卫 | 已修复 | 5e54301 | check:build 增加：dist/dev 存在且保留 Image dev-checks、client production 产物不得 import dev-checks、. /hooks /utils /components/* 的 development 条件必须指向 dist/dev |
| 配置重复 | 已重构 | 5e54301 | 入口扫描 / alias / external 抽到 vite.shared.ts，客户端、SSR、dev 三份配置共用，避免某入口只在某一侧产出 |

说明：Vite 的库构建（lib mode）即使 `--mode development` 也会按生产环境替换
`import.meta.env`，因此 dev 配置里显式 `define` 覆盖；样式仍统一走 `@neut/ui/ui.css`，
dev 产物只影响 JS 诊断。消费者若使用不识别 development 条件的打包器，可 alias 到
`@neut/ui/dist/dev/index.js`（已写入 docs/getting-started.md）。

验证：

- 457 files / 5323 tests；positioner 14 files / 239 tests
- check、check:branches、build（client + SSR + dev）、check:build（含 SSR 冒烟与 dev 产物校验）、
  dev tsc、vite build ./dev、dev 冒烟全部通过

### 第六十九批（2026-11-30，P2 4.8-8 DESIGN.md 补齐）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| 4.8-8 非平凡组件缺 DESIGN.md | 已补齐 | 5c2ba06 | 新增 Tooltip、Dialog、Carousel、Accordion、Popover、Sidebar、ScrollArea、ToggleGroup、Slider 九份 DESIGN.md（状态模型 / SRP 分工 / 文件结构 / 关键决策 / 测试范围） |
| 4.8-8 覆盖情况 | 完成 | 5c2ba06 | 组件目录下 DESIGN.md 从 22 个增至 31 个；其余未写的组件均为扁平/纯样式组件（按 AGENTS「非平凡组件」标准无需单独文档） |

验证：

- 457 files / 5323 tests；positioner 14 files / 239 tests
- check、check:branches、build、check:build（含 SSR 冒烟）、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第七十批（2026-11-30，导出面收敛与 P3-1 结论）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| 内部导出无消费者 | 已修复 | 35869f7 | 以「public 入口可达性（递归解析 export *）+ src/tests/dev 全仓零引用」审计：98 个内部类型/常量去掉多余 `export`；删除真正死代码 `TouchEventHandler`、`SIDEBAR_WIDTH_MOBILE`、`ContextMenuPositioningOptions` 及失效 import；公开导出面（386 个名字）不变 |
| P3-1 余项 Combobox 上下文泛型化 | 已评估，保留现状 | — | 尝试把 5 个子组件的 render-prop 参数改为泛型 `T = never`：类型检查证明 `never` 的属性访问不合法（与 `any` 不同），`unknown` 又会让使用方的 render-prop 失去推断，二者都会破坏现有 DX；真正解决需要把 Combobox 改成"根组件 children 渲染函数"式 API（破坏性变更，超出本审计范围）。已用逐行 biome-ignore 登记，值仍按 unknown 存储在根组件 |
| P2 4.8-14 产物重复输出 | 保持暂缓 | — | positioner 打进 dist 是发布需求（消费者无需安装私有包），与服务端/开发条件构建的重复属于体积换正确性的取舍 |

审计方法（可复用）：`/tmp/dead2.mjs` 式的可达性脚本——先递归解析 `export *` 得到公开导出集，
再对非公开导出统计 "其他 src 文件 + tests + dev" 的引用数，为 0 才判定为无消费者。

验证：

- 457 files / 5326 tests；positioner 14 files / 239 tests
- check / check:branches / build / check:build（含 SSR 冒烟）/ dev tsc / vite build ./dev / dev 冒烟全部通过

### 第七十一批（2026-11-30，MessageScroller-16 布局读取优化）

报告条目 16（scroll 热路径每次两次全量 getBoundingClientRect）中可安全消除的部分：

| 位置 | 原实现 | 现实现 |
|---|---|---|
| `capturePrependAnchor` | 找到首个可见行后调用 `itemTopInViewport`，重复读 element 与 viewport 两次布局 | 直接用已测得的 `rect.top - viewportRect.top`，同一次抓取内 viewport 只读一次、首行只读一次 |
| `restorePrependAnchor` | 先读一次 `itemTopInViewport` 算 delta，滚动后又读一次更新锚点 | 只读一次；滚动后 `anchor.viewportTop = currentTop - delta`（纯算术，无需再测量） |

保持不变的：`contentBottom` 与可见性计算仍按需读全部行（状态派生本身需要），未做跨函数快照缓存——
那会引入"缓存过期/多路径失效"的正确性风险，收益小于复杂度。

验证：message-scroller 19 files / 318 tests 全绿；覆盖率门禁无新增缺口（同步 1 条行号漂移白名单）。

### 第七十二批（2026-11-30，example 消费者工程迁移）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| example 仍停留在 Solid 1 | 已修复 | 441e0ba | solid-js@2 / @solidjs/web / @solidjs/vite-plugin；移除 vite-plugin-solid、lucide-solid、已发布 @neut/ui 依赖 |
| example 实际不可构建 | 已修复 | 441e0ba | 原 CSS 指向 `../node_modules/@neut/ui/dist/ui.css`（本仓库根没有该文件）。改为 Vite alias `@neut/ui → ../src/index.ts`，样式复用 `src/styles/index.css` + `@source "../../src"`；示例永远反映当前分支源码 |
| 验证 | 通过 | 441e0ba | `cd example && bun install && bun run build`（tsc -b + vite build）成功；新增 example/README.md；AGENTS 目录说明同步 |

说明：example 是独立工程（自己的 package.json / bun.lock），不参与根检查；本次迁移保证
"消费者视角"的示例与组件库同步处于 Solid 2。

### 第七十三批（2026-11-30，Solid 1 遗留 API 机械守卫）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| 迁移回归防线只覆盖 createTrackedEffect | 已修复 | ea737d8 | 新增 check-solid-apis.mjs：同时拦截 `solid-js/web`、`solid-js/store`、`splitProps(`、`mergeProps(`、`onMount(`、`<Dynamic`、`classList=`、`createTrackedEffect(`；替换旧的 check-no-tracked-effect.mjs |
| 守卫接入 | 已修复 | ea737d8 | 接入 `bun run check:ci`（CI 的 check job）与 PR 工作流步骤；AGENTS「Solid 惯用法」与 SOLID2_MIGRATION 的守卫清单同步 |
| 守卫有效性 | 已自测 | ea737d8 | 临时植入 `splitProps` 调用 → 退出码 1；移除后恢复 0（守卫非空转） |

当前源码扫描结果：Solid 1 遗留 API 0 处（`solid-js/web`、`solid-js/store`、`splitProps`、
`mergeProps`、`onMount`、`<Dynamic>`、`classList=` 均无命中）。

验证：

- 457 files / 5326 tests；positioner 14 files / 239 tests
- check:ci（含新守卫）、check:branches、build、check:build（SSR 冒烟）、dev tsc、vite build ./dev、dev 冒烟全部通过

### 第七十四批（2026-11-30，文档示例导入守卫）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| 文档示例可能与源码导出脱节 | 已修复 | b514c52 | 新增 check-docs.mjs：解析 README / docs 代码块里的 `@neut/ui` 导入，与源码导出面（递归解析 export 声明 / `export {}` / `export * from`，含 `~/*` 别名）比对；支持 `@neut/ui`、`/hooks`、`/utils`、`/components/<name>` 四类子路径 |
| 守卫接入 | 已修复 | b514c52 / 81a7e02 | 新增 `bun run check:docs`，并随 `check:ci` 执行；AGENTS「开发原则」登记 |
| 守卫有效性 | 已自测 | b514c52 | 临时把 README 示例改成不存在的 `ButtonX` → 报错并退出 1；恢复后 30 份文档全部通过 |

实现要点：只解析代码块（避免叙述文字误报），具名导入逐个校验、默认/命名空间导入跳过；
子路径导出集按 `src/components/<name>/index.ts` 递归计算，不依赖构建产物。

验证：

- 457 files / 5326 tests；positioner 14 files / 239 tests
- check:ci（含 solid2 + docs 两个守卫）、check:branches、build、check:build（SSR 冒烟）、
  dev tsc、vite build ./dev、dev 冒烟全部通过

### 第七十五批（2026-11-30，axe-core 可访问性冒烟）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| 缺少自动化 a11y 检查 | 已补齐 | 974ed84 | 引入 `axe-core` + `tests/utils/axe.ts`（jsdom 关闭对比度/target-size 等布局规则）；17 条组件级冒烟覆盖基础组件/弹层/表单控件；含 1 条反向用例确保 axe 非空转 |
| SelectTrigger 无可访问名称（critical） | 已修复 | 974ed84 | role=combobox 的名称不能来自内容：`SelectValue` 注册 `valueId`，trigger 用 `aria-labelledby` 指向它；无 SelectValue 时退回 `aria-label="Select"`（可覆盖） |
| Slider thumb 无可访问名称 + 忽略 children | 已修复 | 974ed84 | 支持 shadcn 组合式 children；自动模式用根 `aria-label` 给每个 thumb 合成名称（多 thumb 带序号），根在有名称时写 `role="group"` |
| Avatar 在普通 span 上写 aria-label | 已修复 | 974ed84 | 提供 `aria-label`/`aria-labelledby` 时补 `role="img"`，用户显式 role 优先 |
| Switch 嵌套可交互元素 | 已修复 | 974ed84 | 隐藏 input 移到 `role="switch"` 元素之外（nested-interactive），表单/label 转发不变 |

说明：axe 只覆盖「结构/语义」类规则，色彩对比与布局规则在 jsdom 中无意义、已显式关闭；
新增组件应把代表性用法加入 `tests/a11y/components.a11y.test.tsx`。

验证：

- 459 files / 5350 tests；positioner 14 files / 239 tests
- check:ci（含 solid2/docs 守卫）、check:branches、build、check:build（SSR 冒烟）、
  dev tsc、vite build ./dev、dev 冒烟全部通过

### 第七十六批（2026-11-30，axe 覆盖扩展）

| 条目 | 状态 | 提交 | 说明 |
|---|---|---|---|
| axe 覆盖不足 | 已补齐 | b47a441 | 冒烟从 17 条扩到 25 条：新增 ContextMenu、Sheet、Drawer、Carousel、Calendar、Toast、Combobox（打开态）、TimePicker |
| ComboboxTrigger 只有图标、无可访问名称（critical） | 已修复 | b47a441 | 默认 `aria-label="Toggle options"`，可用 `aria-label` 覆盖；补单元断言与文档说明 |

本轮扩展后弹层/组合式组件均无新增 axe 违规；说明此前 Dialog/Sheet/Drawer/ContextMenu 的
ARIA 结构（role、aria-modal、标题关联、listbox/option、aria-activedescendant）经得住检查。

验证：

- 459 files / 5360 tests；positioner 14 files / 239 tests
- check:ci（含 solid2/docs 守卫）、check:branches、build、check:build（SSR 冒烟）、
  dev tsc、vite build ./dev、dev 冒烟全部通过

### 第三批（2026-11-25，PR 已创建/合并）

| 条目 | 状态 | 分支 / 提交 | PR / 标签 | 说明 |
|---|---|---|---|---|
| P1-6 CarouselItem aria-hidden | 已合并 | fix/carousel-item-aria / 1fd01f8 | #131 / automerge, fix | 按 visibleCount 计算可见范围；无 index 时不再隐藏全部 slide |
| P1-9 Popover 吞外部 pointerdown | 已合并 | fix/popover-outside-pointer / aa8e140 | #133 / automerge, fix | 移除 stopPropagation；嵌套 Select/Menu/Combobox 等浮层不再误关父层 |
| P1-10 Sidebar 受控判定 | 已合并 | fix/sidebar-controlled / 105306d | #132 / automerge, fix | 只在 open === undefined 时写内部状态 |
| P1-10 Sidebar isMobile 快照 | 已合并 | fix/sidebar-is-mobile / e14a744 | #134 / automerge, fix | isMobile 改为 Accessor，断点变化驱动桌面/Sheet 切换 |

第三批逐支全量门禁：

- carousel：446 files / 5062 tests（99.92 / 93.35）；positioner 216 tests
- sidebar controlled：446 files / 5063 tests（99.92 / 93.35）；positioner 216 tests
- sidebar isMobile：446 files / 5064 tests（99.92 / 93.35）；positioner 216 tests
- popover：446 files / 5064 tests（99.92 / 93.35）；positioner 216 tests

四支均通过 bun run check、check:branches、build:positioner、build、check:build。

已创建的 PR（均已于 2026-11-24 合并到 main）：

- #123 fix(build): isolate positioner output and verify package entry
- #124 fix(context-menu): keep browser Tab focus movement after closing
- #125 fix(checkbox): support Space/Enter keyboard toggling
- #126 fix(checkbox): preserve accessible name when aria-label is used
- #127 fix(toast): unify expanded state with layout and rendered count

关于 #126：它的 base 先指向 fix/checkbox-keyboard，而 pr-check.yml 只监听 base=main 的 pull_request，所以 retarget（pull_request edited）不会触发 CI。#125 合并后把 #126 的 base 改为 main，再 close/reopen 触发 reopened，CI 通过；随后仓库的 Auto Merge PR job 自动合并了 #126。

合并后 main 的最终门禁（第二十七批合并后）：448 files / 5141 tests，statements 99.93 / branches 93.55 / functions 100 / lines 99.98；positioner 14 files / 216 tests；check、check:branches、build:positioner、build、check:build 全部通过；Node 下 @neut/ui 与 @neut/ui/components/button 均可 import。

后续批次仍未开始：P1-4 起的其余 P1，以及 P2/P3 明细。

## 1. 验证基线

本次审查开始与结束时执行：

    bunx tsc --noEmit                                  -> exit 0
    bunx tsc -p packages/positioner/tsconfig.json --noEmit -> exit 0
    bunx biome check src tests packages/positioner/src packages/positioner/tests -> exit 0（1720 files）
    bun run test:coverage                              -> 446 test files / 5044 tests 全绿
    bun run check:branches                             -> 通过（真实源码构造零遗漏）
    bun run build                                      -> exit 0
    bun run build:positioner                           -> exit 0

覆盖率：statements 99.92%，branches 93.29%，functions 100%，lines 99.98%；positioner 215 个测试全绿。

这些数字说明“没有明显未测试的大块代码”，不说明“行为正确”。下面的许多缺陷恰好位于 100% 覆盖的行上：行被执行了，但断言的是错误结果。

## 2. P0：发布阻断

### P0-1 build:positioner 覆盖根 dist 的 UI 入口（已修复）

位置：
- packages/positioner/vite.config.ts:15-23（rolldownOptions.output.dir = "dist"）
- package.json 的 scripts.build / scripts.build:positioner
- vite.config.ts:71-99（根库构建）

复现：

    bun run build              # dist/index.js 37,755 bytes，是 @neut/ui 根出口
    bun run build:positioner   # dist/index.js 变成 1,620 bytes，导出变成 createPositioner/offset/...
    wc -c dist/index.js        # 1620
    ls packages/positioner/dist/index.js  # 不存在

证据：
- 根构建后 dist/index.js 是 UI 聚合入口，导出 components/accordion 等。
- 执行 build:positioner 后，dist/index.js 开头变成 positioner 的 import/export；dist/ 根下新增 auto-update.js、middleware/、core/、create-positioner.js 等 positioner 文件。
- packages/positioner/dist 只有 .d.ts，没有 .js。
- dist/index.d.ts 仍是 UI 的声明（因为它由 dts 插件写入，和 JS 输出目录不一致），于是 JS 与 d.ts 完全对不上。

影响：
- 任何在根构建之后执行 build:positioner 的本地验证、CI job 或发布脚本，都会把 @neut/ui 的入口变成 positioner。消费者 import { Button } from "@neut/ui" 会得到 undefined/构建失败。
- positioner 自己的 package 也发布不出 JS（虽然当前是 private workspace 包）。
- CI 的 build job 先跑 build:positioner 再跑 build，顺序恰好掩盖了问题；但脚本本身是公开的，任何单独执行都会破坏 dist。

建议修复：
- 在 packages/positioner/vite.config.ts 用绝对路径设置 build.outDir（或去掉 output.dir，改为 build.outDir 指向包内 dist），并验证 packages/positioner/dist/index.js 存在。
- 在 CI 增加一个 npm pack / 入口 smoke test：pack 后检查 dist/index.js 同时包含 UI 与位置器符号，或直接 import 包并断言 Button 存在。
- 不要把“先构建 positioner 再构建根”当作修复；这是顺序掩盖，不是正确性。

## 3. P1：高优先级（功能/无障碍阻断）

### P1-1 ContextMenu 与 DropdownMenu 的 Tab 被吞掉（已修复）

位置：src/components/context-menu/context-menu.keyboard.ts:102-107；src/components/context-menu/ContextMenu/ContextMenu.tsx:107-115；DropdownMenu 复用同一套键盘逻辑。

问题：Tab 分支先 event.preventDefault()，再 closeAll("focus-out")；closeAll 又把焦点 restore 到 trigger。净效果是菜单关闭、焦点停在触发器，浏览器默认的 Tab 移动被取消。

影响：键盘用户在菜单里按 Tab/Shift+Tab，焦点不会去下一个/上一个可聚焦元素，表现为“Tab 失效/被困在触发器”。这违反 WAI-ARIA menu 模式（Tab 应关闭菜单并让焦点继续移动）。

修复：Tab 分支不要 preventDefault；关闭后不要抢回 trigger，让浏览器继续移动焦点；或显式记录 shiftKey 并手动移动到菜单之后/之前的元素。Select 的 Tab 分支（只 setOpen(false)、不 preventDefault）是正确参照。

### P1-2 Checkbox 不能用键盘勾选（已修复）

位置：src/components/checkbox/Checkbox/Checkbox.tsx:64-79。

问题：可见控件是 span[role=checkbox][tabindex=0]，只有 onClick；span 不会把 Space/Enter 合成 click。隐藏 input 是 tabIndex=-1 + aria-hidden，键盘不可达。全组件没有 keydown。

影响：纯键盘用户无法勾选任何 Checkbox（WCAG 2.1.1），这是全库最直接的无障碍阻断之一。

修复：默认使用真正的 button[role=checkbox]（或原生 input 作为可见控件），让 Space/Enter 原生可用；至少补 keydown：Space/Enter 时 preventDefault 并走与 click 相同的变更路径。

### P1-3 Checkbox 的 aria-label 被自引用 aria-labelledby 清空（已修复）

位置：src/components/checkbox/Checkbox/Checkbox.tsx:72。

问题：span 无条件设置 aria-labelledby={local.id}，指向自己的隐藏 input。input 没有文本；ARIA 名称计算中 aria-labelledby 的优先级高于 aria-label，且结果为空时不会回退。使用 dom-accessibility-api 实测：span[aria-label="Select all"] + input#id 的 accessible name 为空；只有外部 label for=id 的路径能得到名字。

影响：仓库自己的 dev/examples/data-table.tsx:144,151 就用 aria-label 写表格选择框，屏幕阅读器只报 “checkbox, not checked”。这是“属性看起来齐全，实际没有名字”的典型。

修复：只在调用方没有 aria-label/aria-labelledby 时才输出自引用 aria-labelledby；或让可见控件成为原生 button/label 可直接命名的元素，从根上移除 hack。

### P1-4 Combobox 分组模式下键盘操作的是“组对象”，Enter 会把整组写进 value

位置：src/components/combobox/Combobox/Combobox.tsx:83-96；ComboboxInput/ComboboxInput.tsx:46-84；ComboboxItem/ComboboxItem.tsx:14-16。

问题：分组模式下 items 顶层是 { value, items } 组对象；filteredItems() 只对顶层做字符串过滤，但方向键、Home/End、Enter、active 判定、aria-activedescendant 全部直接消费 filteredItems()。组内选项在 ComboboxCollection 里才过滤。于是：
- ↓ 无高亮（active 恒 false），aria-activedescendant 指向 [object Object] 派生的非法 id；
- Enter 把组对象写进 value，ComboboxValue 显示 “[object Object]”；
- 输入过滤后 filteredItems() 变空数组，键盘完全失效，但选项仍然可见可点。

影响：官方 Groups 示例的主路径就是坏的；这是“能看见、能点、不能键盘选”。

修复：根状态维护扁平可选项 flatItems（组展开），键盘索引/optionId/Enter 全部基于 flatItems；分组渲染只负责视觉。补 grouped + 键盘 + Enter + 过滤的集成用例。

### P1-5 ComboboxChipsInput 没有 combobox 语义与键盘

位置：src/components/combobox/ComboboxChipsInput/ComboboxChipsInput.tsx:10-31。

问题：chips 模式的唯一输入框是裸 input：没有 role=combobox、aria-expanded、aria-controls、aria-activedescendant、aria-autocomplete；keydown 只处理 Backspace 删 chip。整个 Combobox 目录只有 ComboboxInput 和这里的 Backspace 两处 keydown。

影响：多选形态无法用键盘打开面板、移动高亮、Enter 选择、Escape 关闭；而 docs/components/combobox.md:67-69 明确承诺这些键与“焦点始终在输入框”。多选等于只能鼠标。

修复：把 ComboboxInput 的 role/aria/keydown 抽成共享 hook，由两种输入形态复用；至少补齐 role=combobox、aria-expanded/controls/activedescendant、↑↓/Home/End/Enter/Escape。

### P1-6 CarouselItem 把绝大多数 slide（含可见 slide）从无障碍树摘掉

位置：src/components/carousel/CarouselItem/CarouselItem.tsx:15-25；类型 CarouselItem.types.ts:3-5。

问题：index 是可选的，但 isActive() 在 index 未传时恒为 false；aria-hidden={!isActive()}。因此：
- 不传 index（docs/carousel.md 的示例就是这样）时，所有 slide 都 aria-hidden；
- 多图同屏（dev 示例 basis-1/2）时，第二张视觉可见但 aria-hidden；
- aria-hidden 容器里的链接/按钮仍在 Tab 序列里，键盘会进入“读不到、看不见”的控件。

影响：轮播内容对屏幕阅读器整体消失；测试 CarouselItem.test.tsx:58-70 反而把“未传 index 全部隐藏”写成契约。

修复：不要用 aria-hidden 表达“当前项”；按 currentIndex + 可见数量计算可见区间，对不可见项补 inert 或 tabindex=-1；未传 index 时不要隐藏，或让 CarouselItem 从 context 注册顺序推导索引。同步改错误测试。

### P1-7 Drawer 的 outside-press 不识别 Portal 子浮层，点 Select 选项会关闭整个 Drawer

位置：src/components/drawer/Drawer/Drawer.tsx:83-89（document 捕获阶段监听）。

问题：只要 pointerdown 不在 popup 或 trigger 子树内，就 setOpen(false, "outside-press")。Select/Popover/DropdownMenu/Combobox/TimePicker 都 Portal 到 body，DOM 上不在 drawer-popup 内。移动端“筛选抽屉 + Select”点任意选项，Drawer 先以 outside-press 关闭。

影响：用户填了一半的表单丢失；这是数据丢失级交互 bug。

修复：外部点击判定改为共享的浮层注册表/层栈（见 P1-9、P2 浮层章节），不要只 contains(popup)；或至少识别所有 [data-slot$="-content"]/[data-slot$="-popup"] 浮层。

### P1-8 Dialog/Sheet 关闭完全依赖 animationend，没有兜底，也不校验 target

位置：src/components/dialog/DialogSurface/DialogSurface.tsx:81-85；DialogOverlay/DialogOverlay.tsx:39-42。

问题：show 只能被 surface 或 overlay 的 onAnimationEnd 置 false。没有定时器兜底，没有 event.target === currentTarget 校验。使用方加 motion-reduce:animate-none、没打包 animate-out、或自定义 class 覆盖动画时，关闭永远不会 animationend；overlay 仍 fixed inset-0 拦截点击，页面被一个关不掉的模态层卡死。子元素或入场动画的 animationend 又可能提前卸载，截断退场。

影响：可复现的“页面卡死”级故障；同类 Tooltip/HoverCard 的 usePresence 有 300ms 兜底，Dialog 没有。

修复：复用 usePresence（animationend + target 校验 + 兜底超时），Overlay 不承担卸载职责；卸载只由 surface 在“打开→关闭”的退场完成后执行。补 motion-reduce 与“无 animation”用例。

### P1-9 Popover 外部点击在 document 捕获阶段 stopPropagation，吞掉全页 pointerdown

位置：src/components/popover/PopoverContent/usePopoverContent.ts:57-72,81；SelectContent/SelectContent.tsx:88-98 同款。

问题：判定“外部”后先 closePopover，再 e.stopPropagation()。监听是 document capture，事件还没到 target 就被截断；Solid 的委托监听挂在 document 冒泡，也收不到。于是 Popover 打开时按住页面上的 Slider（Solid onPointerDown）不会开始拖拽；第三方地图/图表/拖拽库在元素上的原生 pointerdown 也收不到。并且只把 [data-slot="select-content"] 当成“内部”，DropdownMenu/Combobox/TimePicker 等 Portal 子浮层被误判为外部并连带关闭。

影响：一个浮层打开时，页面其他区域的指针交互被全局吞掉；嵌套菜单点击会误关外层。

修复：删除 stopPropagation（关闭浮层不需要阻止传播）；外部判定改成统一浮层注册表/层栈，而不是硬编码 select-content。

### P1-10 SidebarProvider 的受控判定挂在 onOpenChange 上，defaultOpen + onOpenChange 永远打不开

位置：src/components/sidebar/SidebarProvider/SidebarProvider.tsx:39-52（受控判定）、:84（isMobile 快照）。

问题一：setOpen 里 if (local.onOpenChange) 只回调、不写内部状态；只有没有回调时才写 _open。这不是仓库统一的“open !== undefined 即受控”。因此 defaultOpen={false} + onOpenChange 的非受控用法点击后状态永远不变；受控 open 但没传回调时又偷偷写内部状态。每次尝试还写 cookie。

问题二：context 里 isMobile: isMobile() 是快照。桌面加载后缩窄窗口，Sidebar 的桌面分支被 hidden md:block 隐藏，Sheet 分支又因为 isMobile 仍为 false 永不挂载：移动端没有侧边栏，也没有入口。

影响：常见用法卡死；响应式切换后侧边栏整体消失。测试只在 render 前 stub 移动端，没有断点切换用例。

修复：用 open !== undefined 判定受控，非受控才写内部；context 存 isMobile: Accessor&lt;boolean>，消费方调用；补“默认关闭 + 回调”和跨断点用例。

### P1-11 DropdownMenu 忽略 details.cancel()，且先写状态再回调（已修复）

位置：src/components/dropdown-menu/DropdownMenu/DropdownMenu.tsx:61-77。

问题：commit 先 setInternalOpen(next)，再回调；closeAll 完全不看 isCanceled，仍然恢复焦点。ContextMenu 已经修成“先回调、cancel 不落状态”，DropdownMenu 没同步。受控调用方传 onOpenChange={(o,d)=>d.cancel()} 点菜单项仍然关闭；若调用方忽略回调，菜单还开着但焦点已被抢到 trigger。

影响：与仓库自己的 ChangeEventDetails 契约、ContextMenu 行为都不一致；非受控用户无法否决一次误触。

修复：commit 先构造 details、回调、if (isCanceled) return，再由调用方决定写状态；closeAll 加“确实关了才恢复焦点”的守卫；补 cancel 回归用例。

### P1-12 Toast 的 expand / hover / 热键展开态与渲染列表脱钩（已修复）

位置：src/components/toast/Toaster/useToaster.ts:38-40,67-71；Toaster.tsx:28-36,50；ToastViewport.tsx:63；Toast.utils.ts:71-79。

问题：渲染条数只看 options.expand()，布局只看 expanded() signal。expanded 初始恒 false，expand prop 从未参与初始化；热键只 setExpanded(true)，不会 toggle。结果：
- &lt;Toaster expand /> 会渲染全部 toast，但布局仍是 grid + grid-area:1/1，4 条卡片重叠；
- hover/热键只改变布局，不会增加渲染条数（visibleToasts 仍是硬上限）；
- docs 说 expand 是“默认展开”、热键“展开/收起”，实际都不成立。

影响：展开态是主要交互之一；重叠的卡片既看不清也点不到。

修复：把展开态收敛成一个来源，例如 expanded = createMemo(() => options.expand() ?? hovered())；渲染条数与布局都用它；热键改为 toggle，或明确文档只支持展开。

### P1-13 RadioGroup 方向键会选中 disabled 项并让焦点卡死（已修复）

位置：src/components/radio-group/RadioGroupItem/RadioGroupItem.tsx:43-62,77-98。

问题：方向键查询所有 [data-slot=radio-group-item]，不过滤 disabled；ctx.setValue(nextValue) 会把值写进 disabled 项，ctx.focusItem 对 disabled button 的 focus() 是 no-op。示例 a / b(disabled) / c：焦点在 a 按 ArrowDown，值变成 b，焦点仍在 a；再按仍算到 b，c 永远不可达。另外所有 radio 都是普通 button，没有 roving tabindex（每个都是 Tab 停靠点），RTL 不反向，Space/Enter 绕过原生 click 导致用户 onClick 不触发。

影响：键盘用户无法越过禁用项，甚至选中一个鼠标明确拒绝的值。

修复：复用 ~/utils/createRovingNavigation（ToggleGroup 已在用），过滤 disabled、处理 RTL、Home/End、roving tabindex；键盘激活走 el.click() 以复用同一条 onClick 链路。

### P1-14 一次 Escape 关闭整叠浮层（无层栈）

位置：Dialog/Dialog.tsx:50-59；Popover/usePopoverContent.ts:74-79；Drawer/Drawer.tsx:75-81；SelectContent/SelectContent.tsx:107-111 等。

问题：每层打开时都往 document 加独立 keydown，没有“仅最上层处理”的栈。Dialog 先注册先执行，Popover 后注册但不检查 defaultPrevented；在 Popover 里按 Esc，Dialog 先关，Popover 也关。Drawer > Select 同理。输入法按 Esc 取消候选词也会顺手关掉浮层（没有 isComposing 守卫）。

影响：一次按键丢失整叠上下文；嵌套表单/未保存内容被关闭。

修复：实现共享 layer 栈（push/pop，只有栈顶处理 Escape/outside-press），Popover 尊重 defaultPrevented 并用 stopPropagation 表示已消费；Esc 处理加 event.isComposing 守卫。

### P1-15 ImagePreload 在 SSR 下直接抛 ReferenceError

位置：src/components/image/ImagePreload.tsx:42-49；触发条件 Image.utils.ts:191（priority/preload）。

问题：第 42 行用 typeof document !== "undefined" 守卫了 querySelector，但第 49 行 &lt;Portal mount={document.head}> 的属性表达式在组件函数体里同步求值。任何 &lt;Image priority /> 在 SSR 渲染时都会抛 document is not defined，整棵树失败。

影响：SSR 用户只要用优先图就崩；仓库没有 SSR 测试。

修复：&lt;Show when={typeof document !== "undefined"}> 包住 Portal；或改用 Solid Assets/服务端 head 注入；至少降级为不渲染而不是抛错。

### P1-16 发布包在 Node/SSR 环境 import 即崩：dist 是客户端预编译 Solid，exports 没有服务端/solid 条件

位置：package.json:60-86；vite.config.ts:49-65；dist/components/accordion/Accordion/Accordion.js:5-8。

问题：solidPlugin() 的客户端 transform 把 JSX 编译成模块顶层 template("&lt;section ...>")；exports 只有 types/import，没有 solid/source/服务端条件。Node/SSR 下 solid-js/web 解析到 server 构建，template 是 notSup，模块加载阶段就抛 “Client-only API called on the server side”。

影响：SolidStart/SSR/SSG 在渲染前就失败；这不是“某个组件运行时小问题”，而是整包不可在服务端 import。仓库多处 DESIGN 声称 SSR 友好（resizable、message-scroller、image 的 dev-checks），与发布产物矛盾。

修复：exports 增加 "solid" 条件指向未编译源码（或独立 server 产物），让消费者 bundler 按环境编译；构建冒烟加入 node -e "import('@neut/ui')"，并在 CI 跑。

### P1-17 浮层元素卸载后 middlewareData 不清空，Tooltip/HoverCard 可永久打不开（已修复）

位置：packages/positioner/src/create-positioner.ts:103-109,119-125,136-141；影响链：TooltipContent/useTooltipContent.ts:75-77,103-107；usePresence.ts:30-65；HoverCardContent/useHoverCardContent.ts:47-49,63-89。

问题：update() 与 effect 早退分支在 reference/floating 缺失时只 setIsPositioned(false)，不清 middlewareData（尤其 hide.referenceHidden）。消费方把 middlewareData 当“当前可见性”门控挂载：isVisible = open && !hide.referenceHidden；mounted 初值 = isVisible()，mounted 控制 &lt;Show>，只有挂载后才 setFloating，才有下一次 update。

复现链：Tooltip 打开 → 滚动使 trigger 完全离开视口 → autoUpdate 触发 hide=true → isVisible=false → Presence 退场卸载 → floating=undefined → effect 早退且不清 data → 滚回去再次 hover（open=true）时 isVisible 仍为 false → mounted 永不置 true → floating 永不挂载 → 永不 update。死锁直到整棵 Tooltip 重挂；HoverCard 同构。

修复：元素缺失分支同时 setMiddlewareData({}) 并重置 placement；或提供 reset() 在 floating 卸载时调用；Presence 不应以 middlewareData 为挂载门（只用 open，hide 驱动透明/动画）。

## 4. P2：中优先级（按域）

说明：下表每行都是已确认的实现/契约问题；影响与修复写得较短，便于排期。P3 的质量项在下一节。

### 4.1 浮层、菜单、焦点、层栈

| # | 位置 | 问题 | 影响 / 修复 |
|---|---|---|---|
| 1 | dialog/Dialog/Dialog.types.ts:12；Dialog.tsx:42-47；DialogOverlay.tsx:27-38；DialogClose.tsx:20-24 | Dialog/AlertDialog/Sheet 的 onOpenChange 只有 boolean，没有 ChangeEventDetails；Overlay/Close 也不看 defaultPrevented | 无法 cancel 或区分 reason；受控“放弃编辑确认”做不到。接入 ~/utils/createChangeEventDetails，先回调后落状态 |
| 2 | dialog/DialogTitle/DialogTitle.tsx:14-16；DialogDescription；Sheet/AlertDialog 同名 | Title/Description 的 id 只 set 不 cleanup | 条件卸载标题后 aria-labelledby 悬空，对话框失去名字。注册时记录 id，onCleanup 仅清自己写入的 |
| 3 | sheet/SheetContent/SheetContent.styles.ts:9；DialogOverlay.styles.ts:2；DialogOverlay.tsx:39-42 | Sheet content 200ms，Overlay 100ms；Overlay 先 animationend 并 setShow(false) | Sheet 退场滑到一半被截断。卸载职责只留给 surface |
| 4 | dialog/DialogSurface/DialogSurface.tsx:40-46 | rAF 无条件 focus surface | 抢走内容里 autofocus/ref-focus 的输入框。先检查 surface.contains(activeElement) 或内容有 autofocus 时跳过 |
| 5 | dialog/DialogClose/DialogClose.tsx:33-40 | 默认 icon-only 分支在 spread 后覆盖用户 class 和 aria-label | 用户自定义位置/文案静默失效。把 class/aria-label 合并而不是覆盖 |
| 6 | popover/Popover/Popover.types.ts:10-11；PopoverContent.tsx:29,52-55；usePopoverContent.ts:35-37,44-51 | modal 只透传；isVisible/hide 没人消费；open=false 立即卸载导致 data-closed/退场动画是死代码；无焦点进入/陷阱 | modal popover 键盘 Tab 进不去；lockScroll=false 时 trigger 滚出视口浮层仍悬空。要么实现 modal（焦点+陷阱+inert），要么删除 prop；用 Presence 分离 mounted/open |
| 7 | popover/usePopoverContent.ts:23-26；PopoverContent.utils.ts:12-17 | 接受 dir 与 inline-start/end，但 toPlacement 不传 dir | RTL 下逻辑方向仍按 LTR。把 props().dir 传给 toPlacement，auto 时读 computed direction |
| 8 | drawer/Drawer/Drawer.tsx:45-50,103,117；DrawerContent.tsx:100-106 | 焦点还原只认 transitionend、只还给 trigger | 受控 open 无 trigger、动画被覆盖时焦点丢到 body；transition 不触发则不卸载。记录 activeElement + 兜底定时器 |
| 9 | drawer/DrawerContent/DrawerContent.tsx（全文件） | modal Drawer 没有 Tab 焦点陷阱 | aria-modal=true 但 Tab 可到背景页面。复用 useDialogFocus/通用 focus trap |
| 10 | hover-card/HoverCardTrigger/useHoverCardTrigger.ts:36-42；HoverCardContent.tsx:42-52 | focus 打开、blur 立即关闭，content 不可聚焦；role=dialog 无 aria-labelledby | 键盘用户无法使用卡片内链接。blur 检查 relatedTarget 是否在 content 内，content tabindex=-1，补标题关联 |
| 11 | tooltip/Tooltip/Tooltip.tsx:15,88-91；TooltipProvider.tsx:9-10 | openDelay 实际默认 0，types/docs 写 700；Provider 默认 0 进一步覆盖 | tooltip 划过即弹，噪音大，与 shadcn/Base UI 不一致。统一默认 700，只保留一个来源 |
| 12 | tooltip/Tooltip/Tooltip.tsx:94-106；HoverCard/HoverCard.tsx:60-72 | requestClose 无 open 守卫，openImmediate 已打开也 commit(true) | 从未打开也 fire onOpenChange(false)；已打开 focus 重复 fire true。commit 里 next===open 时跳过 |
| 13 | tooltip/TooltipContent/TooltipContent.tsx:133-155 | onMouseEnter/onMouseLeave 内部 handler 在 {...rest} 之前，用户传同名事件会覆盖 | 用户 onMouseEnter 一传，tooltip 移入内容不再 keepOpen。用 callEventHandler 串联 |
| 14 | tooltip/TooltipTrigger/TooltipTrigger.tsx:18-25；TooltipContent.tsx:126-131 | 缺 data-slot=tooltip-trigger/tooltip-content；data-disabled 被注释 | 无法按约定选中禁用态/部件；与 AGENTS 示例不符 |
| 15 | context-menu/ContextMenu/ContextMenu.tsx:93-105；ContextMenuPopupSurface.tsx:80-82,109 | 无 anchor 的 defaultOpen/受控 open 仍渲染 opacity:0 的菜单、抢焦点、锁滚动 | 页面滚不动、焦点丢、看不到内容。无 anchor 不渲染/不 focus，或回退到 trigger 中心 |
| 16 | context-menu/ContextMenuSub/ContextMenuSub.tsx:63-83 | setOpen 的 isCanceled 返回值丢失，closeOpenPopup/focusTrigger 仍执行 | 子菜单被 cancel 后仍开着，但焦点已到父菜单，形成孤儿。只有确认关闭才清父登记/移焦点 |
| 17 | context-menu/ContextMenuCheckboxItem.tsx:45-58；DropdownMenuCheckboxItem.tsx:41-54；两个 RadioGroup | 先改内部状态、从不读 details.isCanceled | cancel() 后 aria-checked 仍变。与其他组件 cancel 语义不一致 |
| 18 | context-menu/ContextMenuSubTrigger.tsx:49-62；Dropdown 同款 | 受控/defaultOpen 子菜单不参与兄弟互斥（openedViaParent 只对经父浮层打开生效） | 两个子菜单同时展开重叠。兄弟互斥收敛到父浮层 |
| 19 | context-menu/context-menu.typeahead.ts:31-58；useContextMenuContent.ts:120-126 | typeahead buffer 不随关闭重置；从第一项开始而不是当前项之后 | 关闭后 500ms 内重开输入被旧前缀吃掉；重复字母不循环。关闭时 reset，匹配从 active 之后 |
| 20 | dropdown-menu/DropdownMenuContent.tsx:39；ContextMenuContent.tsx:24-28,43；子菜单默认 right | Dropdown 定位写死 dir=undefined；ContextMenu 把 dir split 后不写到 popup；子菜单默认物理 right | RTL 下 inline-start/end 解析错，Portal 内容 computed direction=ltr。解析后 dir 同步到 popup，子菜单默认 inline-end |
| 21 | dropdown-menu/useDropdownMenuTrigger.ts:22-28；useContextMenuContent.ts:164-171 | ArrowUp/ArrowDown 打开都 focusFirst() | APG 要求 Down→第一项、Up→最后一项。把按键传给 openWithHighlight |
| 22 | ContextMenu.tsx:107-115；DropdownMenu.tsx:73-77 | 焦点恢复只在内部 closeAll；受控 open 外部置 false 时没有任何回收 | activeElement 变 body，finalFocus 失效。监听 open true→false，统一回收 |
| 23 | context-menu/context-menu.positioner.ts:66；dropdown 对应 | hide() 中间件注册了但无人读 middlewareData.hide | trigger 滚出容器/视口后菜单仍悬空。与 Popover/Select 一致消费 referenceHidden |
| 24 | context-menu/ContextMenuContent/ContextMenuPopupSurface.tsx:25-31,66-77,91,121 | &lt;Show when={open}> 同步卸载，data-closed 永不命中 | 菜单没有退场动画，状态机是死的。引入 presence 或删 data-closed |
| 25 | dropdown-menu/DropdownMenuPortal.tsx:4-7；Content 内部还有 Portal | Portal 多渲染一个 wrapper div，且无法指定容器 | 真正浮层恒在 body；多一个 div 干扰 body>div 选择器。实现 container 或删导出 |
| 26 | ContextMenuPopupSurface.tsx:112-146；ContextMenuTrigger.tsx:41-46 | 菜单无 aria-labelledby；horizontal 无 aria-orientation；disabled 根无 aria-disabled/data-disabled | 读屏只听到 “menu”；禁用菜单仍可聚焦。补稳定 id、orientation、disabled |
| 27 | select/SelectContent/useSelectContent.ts:54-89；SelectContent.tsx | 关闭路径无焦点归还 reference | DatePicker/TimePicker/Combobox popup 选择后焦点落 body。在 Popover/Select 关闭时统一还焦 |
| 28 | alert-dialog/AlertDialogAction.tsx:10-15；AlertDialogCancel.tsx:16-21；DialogClose | props.onClick?.(event) 不兼容 Solid bound handler [handler,data] | 数组形式 handler 静默不执行。用 callEventHandler |

### 4.2 表单、输入、选择

| # | 位置 | 问题 | 影响 / 修复 |
|---|---|---|---|
| 1 | checkbox/Checkbox/Checkbox.tsx:86,98-103 | 受控且父级不采纳时，原生 click 已把隐藏 input 翻成 checked=true；memo 不变导致 effect 不重跑 | UI 显示未勾选，但 FormData 提交 "on"。受控时把 DOM checked 复位到 memo 值 |
| 2 | switch/Switch.tsx:64-93 | 可见 span 没有 aria-labelledby；隐藏 input 没有 name/value | &lt;FieldLabel for> 无法命名 Switch；表单提交没有字段。补 aria-labelledby/name/value，或改原生 button+input 结构 |
| 3 | radio-group/RadioGroup/RadioGroup.tsx:65；types:11-12 | name 只进 context，全仓无消费；不渲染任何原生 radio/hidden input | &lt;RadioGroup name> 在 FormData 中不存在。渲染 sr-only radio 或镜像 hidden input |
| 4 | number-input/NumberInput/NumberInput.tsx:73-83,101-114 | commitClamped 在 cancel 后仍 setText(被否决值)；blur 再解析该文本提交 | 被 cancel 的值先显示、再以 reason=blur 生效。commit 返回是否接受，只有接受才写文本；blur 用 value() 对照 |
| 5 | input/Input/Input.tsx:26-42 | type=number 用 Number(target.value)：空串→0，"-"→0，非数字→NaN | 无法清空/输入负数；NaN 进入信号。空值不回调或回调 null；Number.isFinite 校验 |
| 6 | slider/SliderIndicator.styles.ts:5-6；SliderThumb.styles.ts:5-6；useSliderControl.ts:7-23 | indicator 用逻辑 inset-inline-start，thumb 用物理 left；coordToValue 不做 RTL 镜像 | RTL 下 range 条、thumb、拖拽方向互相错位。统一逻辑属性并镜像坐标/键盘 |
| 7 | checkbox/Checkbox.types.ts:6；Switch.types.ts:11；Toggle.types.ts:12；RadioGroup.types.ts:9；Slider.types.ts:10 | onXxxChange 没有 ChangeEventDetails；Checkbox 用 onChange 而非 onCheckedChange | 不能 cancel，拿不到 reason/event/trigger；同族 API 分裂。统一 createChangeEventDetails，Checkbox 改名（breaking） |
| 8 | switch/Switch.tsx:76-78；SliderThumb.tsx:30-35；SliderIndicator.tsx:19-22；SliderControl.tsx:21-26；InputGroupAddon.tsx:18-24 | 内部 handler/style 写在 {...others} 之前，用户同名 prop 会覆盖 | &lt;Switch onClick> 开关失效；&lt;SliderThumb style> 丢 --position；&lt;SliderControl onPointerDown> 拖拽失效；&lt;InputGroupAddon onClick> 不聚焦。拆出 events/style 并用 callEventHandler/合并 style |
| 9 | accordion/Accordion/Accordion.tsx:9-36；AccordionItem.tsx:11-18；AccordionTrigger.tsx:14-19；AccordionContent.tsx:19-26 | disabled/loopFocus/hiddenUntilFound/keepMounted/Item.onOpenChange/Trigger.nativeButton/Content 两个 prop 全未接线 | &lt;Accordion disabled> 仍可展开；loopFocus={false} 无效；页面查找展开、keepMounted 都不存在。删除未实现 prop 或补齐语义 |
| 10 | accordion/Accordion/useAccordion.ts:3-42 | 只处理 ArrowUp/Down，无条件循环，用全局 activeElement 判断，不 scoped 到容器 | orientation=horizontal 无键盘；loopFocus=false 无效；嵌套手风琴同一按键双跳。按 orientation 映射，读 loopFocus，校验 container.contains(activeEl) |
| 11 | accordion/AccordionContent/AccordionContent.tsx:19-26,68-73 | style 被 splitProps 摘掉后从未使用；{...others} 又在 onAnimationEnd 之后 | 用户 style 静默丢失；用户 onAnimationEnd 覆盖内部卸载，关闭后不卸载。合并 style，拆分/串联 onAnimationEnd |
| 12 | accordion/AccordionContent/AccordionContent.tsx:44-49 | panelHeight 只在挂载时测一次，无 ResizeObserver | 内容动态变高/变矮后收起，动画从过期高度开始。观察内容尺寸或每次打开重测 |
| 13 | collapsible/CollapsibleTrigger/CollapsibleTrigger.tsx:9-16 | 受控时仍 setInternalOpen；Trigger 无 aria-controls，Content 无 id/keepMounted | 违反受控只回调；触发器和面板没有 ARIA 关联；无法保留内容状态 |
| 14 | toggle/Toggle/Toggle.tsx:22；Toggle.types.ts:13-14 | value 被 splitProps 吞掉，既不渲染 DOM，也无 ToggleGroup 消费 | 文档“在 ToggleGroup 内使用”不成立；原生 button value 也被丢。删除或透传 |
| 15 | Checkbox.tsx:71；Switch.tsx:68；RadioGroupItem.tsx:84；ToggleGroupItem.tsx:83 | data-checked 三套语义：布尔 "false" 属性仍存在，Tailwind data-checked: 是 presence 变体 | 未选中也会命中 data-checked: 样式；消费者无法用统一选择器。统一 data-checked/data-unchecked presence |
| 16 | checkbox/index.ts；slider/index.ts；Slider/index.ts；CheckboxIndicator 类型 | 文档列出的 CheckboxIndicator、SliderControl/Track/Indicator/Thumb 未导出；CheckboxIndicatorProps 与实现不符 | 消费者无法组合自定义 slider；类型是死的。补齐导出与类型，或标 internal 并从文档移除 |
| 17 | RadioGroupItem.types.ts:9 等菜单/表单类型 | [key:string]: any / value?: any 兜底 | aria-* 拼错、错误类型都静默通过，公开类型失效。显式列出透传键，RadioGroup 用泛型 |

### 4.3 Select / Combobox / Calendar / DatePicker / TimePicker

| # | 位置 | 问题 | 影响 / 修复 |
|---|---|---|---|
| 1 | select/SelectTrigger/SelectTrigger.tsx:29；SelectContent.tsx:137-166 | contentId 只生成、只被 trigger 引用；SelectContent 从未把 id 写到 listbox；listbox 无 aria-label/labelledby | aria-controls 是悬空 IDREF，listbox 无名。把 contentId 落到 role=listbox，补 aria-labelledby |
| 2 | select/SelectContent/SelectContent.tsx:47-72 | moveActive 在 currentIndex=-1 且 dir=-1 时得到 len-2；Enter 只看 activeValue!==undefined，不检查 disabled/注册 | ArrowUp 少走一格；可选中鼠标拒绝的 disabled 值。currentIndex=-1 按方向取 0/len-1；提交前查 disabled |
| 3 | select/SelectItem/useSelectItem.ts:26-34 | 注册表在 onMount 快照 label/disabled，之后不更新 | i18n 切换后 trigger 显示旧文案；运行时解禁/禁用后键盘按旧状态。注册项改存 accessor 或 updateItem |
| 4 | select/SelectContent/useSelectContent.ts:49-53,63-95；SelectContent.utils.ts:55-60,147-168 | useItemAlign 只看 value != null，不看 item 是否注册；对齐分支无 offset/flip/size | value 有值但 item 未注册（异步/URL 旧值）时面板整屏溢出且无滚动。useItemAlign 查 registry，或保留 size/flip 兜底 |
| 5 | select/SelectGroup/SelectGroup.tsx:15-21；SelectValue.tsx:15-19 | listbox 里渲染 li 结构不合法；SelectValue 缺 data-slot | HTML 列表结构非法；slot 钩子不一致 |
| 6 | select/SelectContent + useSelectItem | 根 disabled + 受控 open=true 时 Content 键盘/点击仍可操作 | 禁用 Select 仍能被外部打开并改值。Content/Item 都检查 ctx.disabled() |
| 7 | combobox/Combobox/Combobox.tsx:81；ComboboxItem.tsx:21 | optionId = listId + "-option-" + String(value) | 对象项全部 [object Object]，含空格的值生成非法 id；aria-activedescendant 指向错误元素。用 index 或 WeakMap 生成唯一无空白 id |
| 8 | combobox/ComboboxInput/ComboboxInput.tsx:46-84,112-121；Combobox.tsx:64-73 | activeIndex 不随过滤/关闭重置 | 过滤后高亮越界/跳到非首项；关闭后 aria-activedescendant 悬空。输入/关闭时重置 activeIndex |
| 9 | ComboboxInput.tsx:48,77-80；Combobox.tsx:110-113 | 键盘可选中 disabled 项（filteredItems 含 disabled，selectItem 只查根 disabled） | 鼠标拒绝、键盘能选。导航跳过 disabled，selectItem 做 item 级守卫 |
| 10 | combobox/ComboboxItem/ComboboxItem.tsx:24 | 每个 option tabIndex=0 且无按键处理 | Tab 进入列表后 Escape/Enter 失效，长列表逐项 Tab。option 改 tabIndex=-1，焦点留在输入框 |
| 11 | combobox/ComboboxList/ComboboxList.tsx:14-38 | 高亮项从不 scrollIntoView | 超过可视区后看不到高亮。activeIndex 变化时 scrollIntoView({block:"nearest"}) |
| 12 | combobox/ComboboxEmpty/ComboboxEmpty.tsx:9-14 | class 硬编码 hidden，无任何接线 | 空态永不显示，dev 示例写了也看不到。移除 hidden，读 filteredItems().length |
| 13 | combobox 的 autoHighlight/useComboboxAnchor/--anchor-width/--transform-origin/data-[chips]/size | 公开 prop/文档/样式变量大量未接线；useComboboxAnchor 文档说返回 ref setter，实际返回 signal 元组 | 按文档使用静默无效。接线或删除；文档与类型同步 |
| 14 | calendar/Calendar/Calendar.options.ts:22-31 | disabled 为函数时直接 return disabled(day)，跳过 min/max | min={today} + disabled 函数时，min 之前的日期可点选。先判 min/max，再与函数取 OR |
| 15 | calendar/CalendarDay.tsx:81；Calendar.utils.ts:79-92 | 每个日期每次渲染都 new Intl.DateTimeFormat/toLocaleDateString | 两个月 84 个按钮，每次选择/导航数十次 Intl 构造。缓存 formatter 或 memo data-day |
| 16 | date-picker/DatePicker/DatePicker.tsx:113-121；time-picker/TimePickerContent.tsx:24-31；Combobox popup | 关闭后不归还焦点（Popover 关闭只 closePopover） | 选日期/Esc 关闭后焦点落 body，下次 Tab 从页面开头。统一在 Popover 关闭时还焦 reference |
| 17 | time-picker/time-picker.utils.ts:19-29；TimePickerContent | 列名/占位符 "Pick a time" 硬编码英文 | locale 切换后 aria-label/占位符不跟着变 |
| 18 | time-picker/TimePickerContent.tsx:24-31 | rAF 未在卸载时取消 | 卸载后仍访问 ctx/getColumnElement。保存 raf 并 onCleanup cancel |

### 4.4 结构、导航、布局

| # | 位置 | 问题 | 影响 / 修复 |
|---|---|---|---|
| 1 | tabs/Tabs/Tabs.tsx:7-14,37；accordion/Accordion.tsx:17,46 | dir 默认 "ltr" 并输出到 DOM | &lt;html dir=rtl> 子树被强制 LTR；roving 左右键永不反转。默认 undefined/auto，仅在显式传入时输出 |
| 2 | tabs/Tabs/Tabs.context.tsx:99-108；TabsTrigger.tsx:42-51；TabsList.tsx:25-27 | 注册表/activateOnFocus 是挂载期快照 | 运行时改 value/activateOnFocus 后键盘/roving 指向旧值。注册项存 accessor，activateOnFocus 用 props getter |
| 3 | resizable/ResizableHandle/resizable.handle-drag.ts:107-124,126-133；useDragCursor.ts:16-32 | 只监听 pointerup，无 pointercancel/lostpointercapture；dispose 不 endDrag | dragging 永久 true，全局 cursor:...!important 与 body.userSelect=none 残留，整页无法选中文字。统一 finish()，补 pointercancel/lostcapture，dispose 也 finish |
| 4 | scroll-area/ScrollBar/ScrollBar.tsx:75 | aria-controls="scroll-area-viewport" 指向不存在的固定 id | 多实例串台、断引用。ScrollArea 生成 viewportId 放 context |
| 5 | scroll-area/ScrollBar/ScrollBar.tsx:55-57,80,85-89 | 隐藏只是 opacity-0，tabIndex 恒 0，role=scrollbar 恒在 | 每个 ScrollArea 一个不可见 Tab 停靠点；不可滚动时也无障碍节点。不可滚动时 tabIndex=-1/hidden/inert |
| 6 | pagination/PaginationPrevious.tsx:20；PaginationNext.tsx:21；CarouselPrevious.tsx:48；CarouselNext.tsx:48；SidebarTrigger.tsx:25,27；BreadcrumbSeparator.tsx:21 | cn-rtl-flip 被 7 处使用，但 src/styles 没有定义 | RTL 下箭头/分隔符/侧栏图标不镜像。补 @utility cn-rtl-flip { [dir=rtl] & { transform: scaleX(-1) } } |
| 7 | carousel/Carousel/useKeyboardNavigation.ts:18-42 | 监听挂在根 section，不校验 target/defaultPrevented | 轮播内 input 的 ←/→/Home/End 被劫持翻页。排除 input/textarea/select/contenteditable，或只在自己持有焦点时接管 |
| 8 | carousel/Carousel/useAutoPlay.ts:1-21；Carousel.tsx:22-26 | 参数是普通值；无 hover/focus/visibility 暂停；不读 prefers-reduced-motion | 运行中改 autoPlay/interval 无效；自动播放无法暂停，违反 WCAG 2.2.2。改 accessor + createEffect，补暂停与 reduced-motion |
| 9 | carousel/CarouselDots/CarouselDots.tsx:8-30 | role=tablist/tab 但无 aria-controls/panel、无 roving tabindex、无方向键 | 读屏期待 tabpanel，实际是滚动轮播；N 个点全可 Tab。改成普通 button + aria-current，或补齐 tabs 语义 |
| 10 | sidebar/SidebarMenuBadge/SidebarMenuBadge.tsx:13 | peer-data-[size=default] 永远不命中（SidebarMenuButton 是 md/sm/lg） | 默认尺寸菜单的徽标没有垂直定位。改成 md 或补 default |
| 11 | breadcrumb/BreadcrumbPage/BreadcrumbPage.tsx:13 | role=link aria-disabled=true 仍 tabIndex=0 | 键盘停在一个“点了没反应的链接”上。移除 tabIndex |
| 12 | pagination/PaginationLink | page={0} 时 !!local.icon 为假，按钮内容为空 | 边角渲染空按钮。用 page !== undefined 判断 |

### 4.5 展示、媒体、数据

| # | 位置 | 问题 | 影响 / 修复 |
|---|---|---|---|
| 1 | avatar/AvatarImage/AvatarImage.tsx:16-35 | handleError 只 setImageLoadFailed(true)，src 变化不复位 | 同一 Avatar 内坏图换好图后永远只剩 fallback。createEffect(on(() => props.src, reset)) |
| 2 | avatar/AvatarImage.tsx:11-14；AvatarFallback.tsx:12 | SSR/首帧 imagePresent 恒 false，img 与 fallback 同时输出 | 首屏“图片+首字母”重影，flex 行溢出。imagePresent 渲染期推导，或根 overflow-hidden |
| 3 | image/ImagePreload.tsx:36,39,55-57 | 非响应式解构 imgAttributes；linkKey/href 只算一次；Portal 挂载后才注入 | src 变化后 head 留旧 preload；首屏 priority 图拿不到预加载。响应式读 props，effect 更新/移除 link，SSR 用 Assets |
| 4 | image/Image.tsx:43-50；Image.utils.ts:116-176；dev-checks.ts:281-306 | getImgProps 在 createMemo 里跑 dev 校验/loader 副作用；blurComplete/showAltText 变化会重跑 | 自定义 loader 被额外调用（伪造 400/75）；每次加载完成重复校验。纯函数化，校验移到 onMount/显式 effect |
| 5 | image/Image.utils.ts:86；dev-checks.ts:261-265 | onLoadingComplete 已被 splitProps 消费，otherKeys 永远不含它 | 废弃警告永不可达，但单测直接构造 otherKeys 把它“覆盖”。改传 hasOnLoadingComplete |
| 6 | image/dev-checks.ts:331-341,340,371-375 | 相对 src 每张图 console.error；allImgs 只增不删；PerformanceObserver 不 disconnect | 常见 /hero.jpg 每张打 TypeError；长列表内存增长；HMR 旧 observer 残留。静默回退、限容、可 reset |
| 7 | separator/Separator.tsx:15-23 | 不输出 role=separator / aria-orientation | 分隔符在 AT 里是普通 div；ItemSeparator/SelectSeparator/SidebarSeparator 也没补。默认 role+aria，提供 decorative 开关 |
| 8 | data-table/data-table.utils.ts:2-5；createTableColumns.ts:40-49 | compareValues 对 Date 用 String().localeCompare；alphanumeric 未实现 | Date 列按星期名排序；alphanumeric 是死选项。加 Date/valueOf 分支，或用 Intl.Collator numeric |
| 9 | data-table/createRowModel.ts:61-63 | 空表 getPageCount() 返回 1 | 消费方 pageCount===0 的空态判断失效。允许 0，边界放到 canPrev/canNext |
| 10 | spinner/Spinner.tsx:10-18；AttachmentMedia.styles.ts:4 | Spinner 缺 data-slot | Attachment 里 *:data-[slot=spinner]:size-6 永不命中。补 data-slot="spinner" |
| 11 | progress/Progress/Progress.tsx:42-47；progress/index.ts | 手写 sr-only span 含字面量 x；fixed top-0 left-0 无 pointer-events-none；Track/Indicator 未导出；ml-auto 的 RTL | 部分 AT 播报 x，1px 元素盖左上角；无法组合 Track/Indicator。用 sr-only，导出或标 internal，ml-auto→ms-auto |
| 12 | item/ItemActions/ItemActions.tsx:8-15 | 渲染 p 但允许多态 div 子元素 | &lt;p>&lt;div> 在 SSR 被解析器改写，hydration 不一致。改 div |
| 13 | button-group/ButtonGroup/ButtonGroup.tsx:7-22 | 不传 orientation 时 DOM 没有 data-orientation | [data-orientation=horizontal] 样式失效。mergeProps 默认 horizontal |
| 14 | aspect-ratio/AspectRatio.tsx:10-16 | style 只写 --ratio，{...others} 里用户 style 会整个覆盖 | 用户传 style 会丢 ratio。合并 style |
| 15 | label/Label.tsx:13-14 | 用 [aria-labelledby="..."] 拼接选择器 | htmlFor 含引号/反斜杠会抛 DOMException 或选错元素。用 CSS.escape 或按 id 查 |

### 4.6 Toast / Questionnaire / MessageScroller

| # | 位置 | 问题 | 影响 / 修复 |
|---|---|---|---|
| 1 | toast/Toast/useToastLifecycle.ts:67-85 | 常驻判定只看 current.duration，不看解析后的 options.duration() | &lt;Toaster duration={Infinity}> 1ms 内 closed；duration=0 也立即关闭。先算 delay，再判 !isFinite 或 <=0 |
| 2 | toast/state/toast.ts:43-47；promise-toast.ts:28-35,73；store.ts:68-80 | toast.promise 断言返回 string，无 loading 时实际 undefined；dismiss(undefined) 会关全部 | const id = toast.promise(...); toast.dismiss(id) 误关整页。返回 string 或 undefined，或始终生成 id |
| 3 | toast/Toast/useToastLifecycle.ts:66-85；ToastViewport.tsx:74-75 | 自动关闭不因 hover/focus/visibilitychange 暂停 | 读长文案/点 action 时被计时器抽走。暂停并保存剩余时间 |
| 4 | toast/Toaster/Toaster.tsx:40-43；Toaster.types.ts:20-33,35-61；ToastViewport.tsx:86-98；Toaster.utils.ts:82-91 | Toaster.class、invert、theme、ToastOptions.classes/style/descriptionClass/actionButtonStyle/cancelButtonStyle/toasterId、ToastT.invert 未接线；swipeDirections 完全无手势代码 | 按文档使用全部静默无效；移动端无法滑动关闭。接线或删除并标 deprecated |
| 5 | toast 的 getHistory | getHistory 直接返回当前 toasts，remove 后历史不存在 | 与 Sonner 的 history 语义不符。维护独立 history 或在文档明确别名 |
| 6 | toast/Toast/useToastLifecycle.ts:51-57 | 退场 setTimeout 未保存/未 cleanup | 卸载后仍写 store；同 id 重建时旧 timer 可能误删新 toast。保存 timer + onCleanup + id/version 校验 |
| 7 | questionnaire/Questionnaire/Questionnaire.tsx:10-22,48 | onKeyDown 未 split，内部 onKeyDown 在 spread 后覆盖 | 用户 onKeyDown 调用次数 0。拆出并 callEventHandler，按 defaultPrevented 决定是否继续 |
| 8 | questionnaire/useQuestionnaireChoice.ts:90-99；questionnaire-choice.utils.ts:54-65；useQuestionnaireInput.ts:72-79 | 用 event.defaultPrevented 当取消信号，但原生 change 不可取消 | 真实交互中 preventDefault 永远无效；单测用可取消 Event 掩盖。改用显式 details.cancel 或删除该语义 |
| 9 | questionnaire/useQuestionnaireInput.ts:52-70；questionnaire.answers.ts:151-158 | 受控 input 的同步 effect 不依赖 resetVersion | form.reset() 后输入框仍显示 value，但 name 被移除、FormData 为空。effect 依赖 resetVersion |
| 10 | questionnaire/questionnaire.shortcuts.ts:31-35,42-55；keys.ts:103-112 | 答案分支分配快捷键不过滤 disabled | 禁用选项仍显示徽标并消耗字母，按了无效。过滤 isAnswerDisabled |
| 11 | questionnaire/questionnaire.keys.ts（无 Escape 分支） | 文档/DESIGN 承诺 Esc 退出输入焦点，实际没有 | 文档承诺缺失；补 Escape 或改文档 |
| 12 | message-scroller/message-scroller.anchoring.ts:309-331 | 新增单锚点行无条件 scrollToElement，不看 isFollowing/autoScroll | 用户翻历史时被新回合强行拉走，DESIGN 说“读者在实时边缘时”才锚定。加 isFollowing/live edge 守卫 |
| 13 | message-scroller/MessageScrollerButton.tsx:48-64 | 键盘激活后无条件 blur()，焦点落 body | 方向键/PageDown 不再滚动视口，Tab 重新从文档开头。移到 viewport 或按 :focus-visible 判断 |
| 14 | message-scroller/MessageScrollerButton.tsx:31-43,82-84 | 显式 aria-label="Scroll to end" 覆盖用户值 | 自定义文案/i18n 失效。local["aria-label"] ?? 默认值 |
| 15 | message-scroller/MessageScrollerButton.tsx:87,92 | rtl:translate-x-1/2 与 left-1/2/-translate-x-1/2 冲突 | RTL 下按钮偏离中心 32px。删除 rtl 位移或改逻辑定位 |
| 16 | message-scroller/anchoring.ts:377-381；dom-measure.ts:63-79；anchoring.ts:97-116；visibility.ts:86-103 | scroll 热路径每次两次全量 getBoundingClientRect | 长会话滚动强制布局/掉帧。合并到单个 rAF，缓存 offset，scrollend 再做 prepend 捕获 |

### 4.7 Positioner / hooks / 打包

| # | 位置 | 问题 | 影响 / 修复 |
|---|---|---|---|
| 1 | packages/positioner/src/middleware/size.ts:17-32；tests/middleware/size.test.ts | availableWidth/Height 永远算“左上角到边界右下角”，不看 placement | top/left placement（flip 后）空间算反，ContextMenu/Select 的 max-height 过大，面板溢出。按 side 计算：top 用 y-boundary.y，left 用 x-boundary.x |
| 2 | packages/positioner/src/middleware/containing-block-offset.ts:49-79；utils/dom.ts:17-31 | absolute 下 state.x/y 含 scroll，祖先 rect 是视口坐标，直接相减；用 border-box；漏 html | 滚动后位置差 scrollX/Y；fixed + border 差 1px。按 strategy 转坐标，用 padding-box，循环含 html |
| 3 | packages/positioner/src/middleware/flip.ts:74-123 | 当前溢出基于已含 offset 的 x/y，候选溢出用不含 offset 的原始坐标 | 临界空间翻到更差一侧（最坏 2×offset）。候选坐标叠加累积位移，或 reset 后重算 |
| 4 | packages/positioner/src/middleware/hide.ts:37-45 | referenceHidden 只和视口比，不检查 clipping ancestors | trigger 在 overflow 容器里被裁掉但仍在视口坐标时，浮层悬空。用 getOverflowAncestors 求裁剪矩形交集 |
| 5 | packages/positioner/src/middleware/shift.ts:4-13,16-44；docs/positioner.md:69 | mainAxis 固定 y、crossAxis 固定 x，与 floating-ui 语义相反；limiter 未实现 | 按 upstream 习惯传参会 clamp 错轴。按 placement 计算 side/alignment 轴，或改名；补 limiter 或删文档 |
| 6 | packages/positioner/src/utils/floating.ts:15-29,32-46；core/placement.ts:51-94 | RTL 只映射 side，不映射 alignment；getTransformOrigin 不感知 dir | RTL 下 top/bottom 的 align=start/end 贴反边，动画原点错。把 rtl 传给坐标计算，翻转 align/origin |
| 7 | packages/positioner/src/middleware/offset.ts:22-33；utils/floating.ts:69-72；docs/positioner.md:68 | alignOffset 在 align=end/RTL 下符号错误；alignmentAxis 未实现 | align=end 时偏移方向相反/双倍。按 upstream crossAxisMulti 与 end 取反 |
| 8 | src/hooks/useFontLoader.ts:94-99,105-119 | 默认参数 targetRef = document.documentElement 在调用时求值 | SSR 直接 ReferenceError；apply:false 也逃不掉。默认 undefined，在客户端 effect 内兜底 |
| 9 | src/utils/logger.ts:71；Button.tsx:50；Image dev-checks；vite build | import.meta.env.DEV/PROD 在库构建时静态固化 | 发布包开发期诊断永久失效；docs 说会 warn 但实际没有。用消费者可求值的 NODE_ENV 或发布 source/dev 条件 |
| 10 | package.json:54-86；README/docs CSS 路径 | exports 没有 ./ui.css，dist/ui.css 存在但包 specifier 被拒 | 安装包用户没有可移植样式入口；pnpm/PnP 下相对路径易碎。加 "./ui.css" 与顶层 style |
| 11 | package.json:60-86；src/index.ts:64-65 | BaseProps/PolymorphicProps/Placement/Positioner 随 dist 发布但根出口/./types 不可达 | 消费者无法引用公共类型。加 type-only export 与 ./types |
| 12 | package.json:81-84；dist/components | ./components/* 允许深路径，297 个子组件只有 index.d.ts 没有 index.js | TS 可解析、运行时 404。显式列出子路径或生成 index.js |
| 13 | src/hooks/useScrollEdges.ts:48-67 | 只 observe 首个子元素，MutationObserver 只 childList | 后续子元素文本/图片/class 改高度时箭头不刷新。observe 所有直接子元素或内容 wrapper，增加 characterData/attributes |
| 14 | src/hooks/useScrollLock.ts:57-59,99-120 | 解锁无条件回写 scrollTop/scrollLeft；部分释放不清 allowedSelectors | 锁定期间的路由滚动/scrollIntoView 被覆盖；已关闭浮层的 selector 仍放行。只在未滚动时恢复，按引用清理 selector |
| 15 | docs/positioner.md:67-75 | 文档写 offset 支持 alignmentAxis、shift 支持 limiter、size 应放在 flip/shift 之前 | 与实现/调用点不符，误导使用者。文档按实现修正，同时决定 API 是否补齐 |

### 4.8 工程化、测试、文档（汇总）

| # | 位置 | 问题 | 影响 / 修复 |
|---|---|---|---|
| 1 | .github/workflows/publish.yaml；bump-new-version.yaml | 发布/版本工作流用 npm install/npm ci/npm run build；仓库只有 bun.lock，npm ci 没有 package-lock，必然失败；同时与 AGENTS 的“一律用 bun”冲突 | 发布链路不可靠。统一 bun install --frozen-lockfile + bun run build；删掉重复的发布工作流 |
| 2 | .github/workflows/pr-check.yml；package.json:scripts.check | bun run check 里是 biome check --write，CI 名义校验却会改文件并以 0 退出；CI 另外用 biomejs/setup-biome@v2 全局 Biome，版本可能漂移 | 未格式化的 PR 也能过；本地/CI 格式化结果不一致。CI 用 --write=false，版本固定为 devDependency |
| 3 | .github/scripts/test-affected.mjs:185-201 | 只要改到 tests/ 下的 helper，就只跑 helperDependents，不再跑正常的 --changed 受影响测试 | 源码改动 + helper 改动同时存在时，相关组件测试被跳过。两种结果取并集 |
| 4 | .github/scripts/check-classlist.mjs:95,115,126-129 | 一个文件任意位置写 classlist-opt-out 就豁免整个文件；规则 2 的 appliesClassList 也是文件级 | 兄弟组件漏传 classList 仍能过。按组件函数判定 opt-out/规则 2 |
| 5 | biome.json:31-35 | 关掉了 useKeyWithClickEvents、useSemanticElements、noStaticElementInteractions、noExplicitAny | 恰好让 Checkbox/Radio/菜单这类手写 ARIA 组件的键盘问题逃过静态检查。至少开启 ClickEvents 或加自定义规则/测试 |
| 6 | tests/ 与 packages/positioner/tests | 大量测试断言“当前实现”而非“正确行为”：CarouselItem 未传 index 全 aria-hidden、ScrollBar aria-controls 固定字面量、ComboboxItem tabindex=0、MessageScrollerButton 先 blur、Questionnaire 用可取消 Event 测 change | 绿测试固化了缺陷，后续修复要先改测试。测试应描述用户可见行为/ARIA 契约，而不是实现细节 |
| 7 | tests/ 覆盖结构 | 几乎没有 SSR、RTL、跨断点、真实动画/reduced-motion、FormData、pointercancel、嵌套浮层层栈用例 | 本次 P1/P2 大量落在这些空白区。补最小跨域测试矩阵 |
| 8 | 组件目录 | 非平凡组件缺 DESIGN.md：dialog、alert-dialog、popover、tooltip、slider、radio-group、checkbox、switch、sidebar、scroll-area、carousel、accordion、table 等 | AGENTS 要求非平凡组件补 DESIGN；文档与实现取舍无法追溯。按 tabs/DESIGN.md 格式补齐 |
| 9 | docs/components.md；docs/components/*；README | 文档漂移：Tooltip openDelay 写 700 实际 0；Accordion 写 hiddenUntilFound/keepMounted 实际没实现；Checkbox/Slider 的 parts 没导出；Popover modal 只透传；Toast swipeDirections 没实现、expand 不展开；positioner 的 alignmentAxis/limiter 不存在、size 顺序自相矛盾 | 使用者按文档写得到静默无效/错误行为。每次修实现同步文档，CI 加文档示例 smoke |
| 10 | src/utils/logger.ts；Button；Image；useFontLoader | 库构建把 DEV/PROD 静态固化，发布包开发期诊断全部被裁 | 装包开发者看不到 Button/Image/字体警告，docs 承诺失效。改为消费者可求值的 NODE_ENV 或发布 source/dev 条件 |
| 11 | package.json:60-86；dist | dist/index.js 的 CSS import 变成空；exports 没有 ./ui.css；./components/* 深路径 297 个子组件只有 d.ts；dist/lib 没有 JS | 样式入口与深路径导入不可靠。补导出、生成子路径 index.js 或收紧 exports |
| 12 | tsconfig.json:29 | include 不含 vite.config.ts/vitest.config.ts/vitest.setup.ts；exclude dev/example | 配置文件和 playground 不被类型检查；dev 改动只能靠人工。至少把配置文件纳入，dev 用单独 tsconfig |
| 13 | package.json scripts.start | start: vite 直接跑仓库根，没有 index.html | 脚本基本不可用。删除或改成 dev |
| 14 | 构建产物 | 根构建同时输出 dist/packages/positioner/src/* 与根 positioner 模块，存在重复 | 包体积/维护双份；preserveModulesRoot 与 alias 组合需整理 |

## 5. P3：代码质量与低风险项

这一节不再重复上面已经给出的行为缺陷，只列“修不修都不影响主流程、但会持续增加维护成本”的问题。

| # | 位置 | 问题 | 建议 |
|---|---|---|---|
| 1 | context-menu 与 dropdown-menu 的 Item/CheckboxItem/RadioItem/SubTrigger | 约 750 行逐行复制；本次 cancel/ArrowUp/Tab 问题都在两份里重复出现；DropdownMenuSub 还 re-export ContextMenuSub，报错文案仍是 ContextMenuSub | 抽 menu 共享核心（useMenuItem/useSubmenuTrigger/CheckableItem），至少先共享键盘与 cancel |
| 2 | 菜单目录 21 处 [key:string]: any；RadioGroup value?: any | 公开类型失效：错拼 aria-*、传错类型都编译通过；RadioItem 与 Group 的 value 失去关联 | RadioGroup 泛型化；透传键显式列出；删索引签名 |
| 3 | 多处函数 > 20 行（message-scroller.anchoring.ts 的 handleContentChange、Image.utils.ts 的 getImgProps、dev-checks.ts 的 runDevChecks、useAccordion 等） | 违反 AGENTS 的单函数 20 行约定，状态/DOM/编排混在一起 | 按 SRP 拆；拆前先补行为测试；不要用正则切源码（AGENTS 已警告） |
| 4 | context-menu.trigger.utils.ts:26-37 的 isBeyondTolerance | 只有测试引用，真实 long-press 内联重写了同一判断 | 删除或复用，避免“测试覆盖死代码”的假安全感 |
| 5 | src/types/index.ts:3-6 的 MakeRequired/TimeoutID | 定义并导出但全仓无使用，也不在包根出口 | 删除或从公共类型中真正导出 |
| 6 | src/utils/get-style.ts | 只在 public export 与测试中使用，组件内无消费者；每次无效输入 console.warn | 若保留，改为 logger/静默；否则删除 |
| 7 | src/components/message-scroller/REFACTOR-PLAN.md | 源码目录里放历史重构计划（已执行完毕） | 移到 docs/ 或删除；源码目录只留 DESIGN.md |
| 8 | 硬编码英文：Spinner aria-label="Loading"、Toast "Close toast"、TimePicker "Pick a time"、MessageScroller "Scroll to end"、Questionnaire Previous/Next/Skip/Submit | 库使用者无法本地化可访问名称/默认文案 | 允许传入 label/children；或集中 i18n 常量；至少在 docs 明说 |
| 9 | Progress 的 sr-only span 字面量 x；ItemActions 的 p；ButtonGroup 默认缺 data-orientation；AspectRatio style 覆盖；Label 选择器拼接 | 小但确定的质量问题 | 分别：用 sr-only/删除 x、改 div、mergeProps 默认、合并 style、CSS.escape |
| 10 | 大量组件的 {...others} 顺序不一致 | 同一个库里有“内部赢”“用户赢”“用户回调被吞”“内部行为被吞”四种；Accordion/ScrollArea/Slider/Switch/Resizable/Questionnaire 都中招 | 统一约定：需要暴露的事件用 callEventHandler，不需要的用 addEventListener；style 显式合并；加机械检查 |
| 11 | 各组件 data-slot 命名/有无不一致 | Tooltip 缺 trigger/content slot，Spinner 缺 slot，SelectValue 缺 slot；AttachmentMedia 依赖不存在的 slot | 建 data-slot 清单/机械校验，与 shadcn 命名对齐 |
| 12 | 文档中的 props 表与类型/实现不同步 | 本次至少 8 处（Tooltip delay、Accordion、parts、Popover modal、Toast swipe/expand、positioner 三个参数、CSS 路径） | 把 docs 示例纳入构建/测试；公开 prop 变更必须同步文档 |
| 13 | 组件 index.ts 的导出面 | CheckboxIndicator、SliderControl/Track/Indicator/Thumb 有目录/样式/类型但不导出；ProgressTrack/Indicator 同样 | 明确 public parts 清单；要么导出，要么标 internal 并删文档 |
| 14 | package.json 的 exports/typesVersions | 无 ./types、无 ./ui.css、深路径类型与运行时不对称 | 收敛为显式白名单；加 npm pack + import 冒烟 |
| 15 | README 的样式导入路径 | 用 ../node_modules/@neut/ui/dist/ui.css 绕过 exports | 加 ./ui.css 导出并统一文档；避免依赖 node_modules 物理布局 |

## 6. 组件矩阵（60 个）

标记说明：P1/P2/P3 表示该组件存在对应级别问题；“干净”表示本次未发现高信号行为缺陷，不代表绝对无瑕疵。

| 组件 | 结论 | 关键问题 |
|---|---|---|
| Accordion | P2/P3 | disabled/loopFocus/hiddenUntilFound/keepMounted 空实现；键盘只支持竖直；Content style 丢失；onAnimationEnd 被覆盖 |
| Alert | 干净 | role=alert、样式、透传正常 |
| AlertDialog | P2 | onOpenChange 无 details；Title id 不清理；Action/Cancel bound handler 失效；单独用 Overlay 会关闭 |
| AspectRatio | P3 | 用户 style 覆盖 --ratio |
| Attachment | P3 | 依赖 Spinner 的 data-slot，但 Spinner 没输出，垂直布局放大样式失效 |
| Avatar | P2/P3 | AvatarImage 失败状态不复位；SSR 首帧 img+fallback 同时渲染 |
| Badge | 干净 | 变体/透传正常 |
| Breadcrumb | P3 | BreadcrumbPage 多余 tabIndex；cn-rtl-flip 未定义 |
| Bubble | 干净 | 纯展示 |
| Button | 干净 | 主要路径正常；icon-only 的 dev 警告在发布包被裁 |
| ButtonGroup | P3 | 不传 orientation 时无 data-orientation |
| Calendar | P2 | disabled 函数短路 min/max；每日 Intl 构造性能 |
| Card | 干净 | 纯展示 |
| Carousel | P1 | 未传 index 全 aria-hidden；键盘劫持输入；autoPlay 不暂停/不响应；Dots 语义不完整 |
| Checkbox | P1 | 无键盘；aria-label 被清空；受控 DOM 脱节；data-checked 语义 |
| Collapsible | P3 | 受控仍写内部；无 aria-controls/keepMounted |
| Combobox | P1 | 分组键盘/Enter 写坏 value；chips 无键盘；id/activeIndex/disabled/tab stop/空态/死接线 |
| ContextMenu | P1 | Tab 被吞；无锚点隐身抢焦点；子菜单 cancel 孤儿；兄弟子菜单并存；typeahead 残留；RTL/ArrowUp/focus |
| DataTable | P2/P3 | Date 按星期名排序；alphanumeric 死选项；空表 pageCount=1 |
| DatePicker | P2 | 选择后焦点不还 trigger |
| Dialog | P1/P2 | animationend 无兜底可卡死；Esc 关整叠；onOpenChange 无 details；Title id 不清理；rAF 抢 autofocus |
| Drawer | P1/P2 | 点 Portal 子浮层关闭整个抽屉；无焦点陷阱；焦点还原只认 transitionend/trigger |
| DropdownMenu | P1/P2 | 忽略 cancel；Tab 被吞；RTL/ArrowUp/focus/Portal/hide；Checkbox/Radio cancel |
| Empty | 干净 | 纯展示 |
| Field | 干净 | FieldError 去重/role=alert 正常 |
| HoverCard | P2 | 键盘无法使用内容；false onOpenChange；内容 role=dialog 无名字 |
| Image | P2/P3 | SSR preload 崩溃；preload 陈旧/迟到；dev 校验副作用；相对 src 每张报错；废弃警告不可达 |
| Input | P2 | number 空串→0、负数难输入；defaultValue/form.reset 语义 |
| InputGroup | P2/P3 | 用户 onClick 覆盖内部聚焦；querySelector("input") 不覆盖 textarea |
| Item | P3 | ItemActions 渲染 p |
| Kbd | 干净 | 纯展示 |
| Label | P3 | 选择器字符串拼接；onClick 可覆盖内部 |
| Marker | 干净 | 纯展示 |
| Message | 干净 | 纯展示；未发现监听器/状态缺陷 |
| MessageScroller | P2 | 新锚点无条件抢滚动；按钮 blur 丢焦点；aria-label 覆盖；RTL；滚动热路径 O(n) |
| NumberInput | P2 | cancel 后文本仍被显示并在 blur 再提交 |
| Pagination | P3 | page=0 空按钮；cn-rtl-flip |
| Popover | P1/P2 | capture stopPropagation 吞全页；modal/hide/退场/焦点/还焦/RTL 缺失 |
| Progress | P3 | 字面量 x 的 sr-only、Track/Indicator 未导出、ml-auto RTL |
| Questionnaire | P2 | onKeyDown 被覆盖；change cancel 不可能；受控 reset 丢 FormData；disabled 快捷键；Esc 缺失 |
| RadioGroup | P1/P2 | 方向键选中 disabled 并卡死；无 roving tabindex；name 死代码；RTL；onClick 绕过 |
| Resizable | P2 | 无 pointercancel/lostcapture，dragging/全局光标样式可永久残留 |
| ScrollArea | P2 | aria-controls 指向不存在 id；不可见滚动条仍 Tab |
| ScrollArrows | 干净 | hover scroll 的 rAF/timer 有清理；未发现泄漏 |
| Select | P2 | contentId 悬空；ArrowUp off-by-one；Enter 可选 disabled；注册表快照；itemAlign 退化；还焦；li 结构 |
| Separator | P2 | 无 role=separator/aria-orientation |
| Sheet | P2 | Overlay 100ms 截断 content 200ms；onOpenChange 无 details；Title id 不清理 |
| Sidebar | P1 | defaultOpen+onOpenChange 卡死；isMobile 快照跨断点失效；Badge size 死规则 |
| Skeleton | 干净 | 纯展示 |
| Slider | P2 | RTL thumb/indicator 相反；spread 覆盖 style/handler；缺 details；数组/标量冻结 |
| Spinner | P2 | 缺 data-slot，Attachment 样式失效 |
| Switch | P2 | 无 aria-labelledby/name/value；onClick 被 spread 覆盖；form 提交缺失 |
| Table | 干净 | 原生 table 语义；RTL text-left 为低信号 |
| Tabs | P2 | dir 默认 ltr；注册表/activateOnFocus 快照 |
| Textarea | 干净 | 原生透传 |
| TimePicker | P2 | 关闭不还焦；i18n 硬编码；rAF 未清理 |
| Toast | P1/P2 | expand 与渲染脱钩；Toaster duration 0/Infinity 立即关闭；promise 类型；不暂停；大量死 prop；swipe 未实现；退场 timer 泄漏 |
| Toggle | P3 | value 被吞；data-checked 语义 |
| ToggleGroup | 干净 | cancel/roving/RTL 处理正确；未发现高信号缺陷 |
| Tooltip | P2 | openDelay 0 vs 700；false onOpenChange；内容事件被覆盖；缺 data-slot/disabled |

## 7. 修复路线建议

### 第 0 阶段：发布阻断（当天）

1. 修 packages/positioner/vite.config.ts 的输出目录（绝对路径/outDir），确认 packages/positioner/dist/index.js 存在且根 dist/index.js 仍是 UI 入口。
2. 在 CI 增加 npm pack + import smoke：pack 后从 tarball import @neut/ui，断言 Button/Dialog/toast/createPositioner 都存在；再分别验证 @neut/ui/ui.css 与 @neut/ui/components/button 可解析。
3. 修 exports：./ui.css、./types、./components/* 的运行时/类型对称；加 solid 条件或 server 产物。

### 第 1 阶段：键盘与无障碍阻断（1-2 周）

1. 菜单 Tab 行为、Checkbox 键盘/可访问名、RadioGroup roving+disabled、Combobox 分组/chips、CarouselItem aria-hidden。
2. 用 @testing-library/user-event 写“真实键盘路径”用例：Tab、Shift+Tab、Space、Enter、方向键、Home/End、Escape、输入法 Esc。
3. 用 dom-accessibility-api 断言关键控件的 accessible name（Checkbox/Switch/Dialog/Combobox/Select/菜单）。
4. 开启 Biome 的 useKeyWithClickEvents/useSemanticElements/noStaticElementInteractions（或对例外写显式 ignore 并说明）。

### 第 2 阶段：浮层架构（2-3 周）

1. 引入共享 layer 栈：push/pop + 只有栈顶处理 Escape/outside-press；Portal 子浮层注册自己，Drawer/Popover 不再误关。
2. 统一焦点管理：打开时记录 activeElement，关闭时若焦点仍在浮层内则还 reference；modal 实现 focus trap/inert。
3. 统一 presence：animationend + target 校验 + 兜底超时；Dialog/Sheet/Drawer/菜单/Popover 共用；motion-reduce 下立即卸载。
4. 清理 document capture + stopPropagation 的反模式。
5. 修 positioner 的 middlewareData 清理、size/flip/hide/offset/shift 语义。

### 第 3 阶段：API 契约与死接线（2-3 周）

1. 所有 onOpenChange/onValueChange/onCheckedChange 明确 details 策略（要么统一有，要么在 docs 明确例外）；DropdownMenu/Checkbox/RadioGroup/Slider/Toggle 至少支持 cancel 或移除该承诺。
2. Accordion/Toast/Popover/Combobox/Select 的未实现 prop 二选一：接线或删除，并在类型/文档/DESIGN 同步。
3. FormData 能力：Switch/RadioGroup/Checkbox 的 name/value/受控 DOM 同步。
4. NumberInput/Input 的空值/半成品/取消语义。

### 第 4 阶段：响应式、RTL、SSR（2 周）

1. Sidebar isMobile 改 accessor；补跨断点用例；defaultOpen+onOpenChange 修正。
2. 全库 RTL 收敛：dir 默认继承、alignment 映射、cn-rtl-flip 定义、Slider/MessageScroller/Progress 的逻辑属性。
3. SSR：useFontLoader/ImagePreload/Dialog defaultOpen；exports solid 条件；Node import smoke。

### 第 5 阶段：文档、测试、工具（持续）

1. 修 docs/components.md、docs/components/*、docs/positioner.md、README 的 8 处漂移；每次实现变更同步。
2. 补 DESIGN.md（dialog/popover/tooltip/slider/sidebar/scroll-area/carousel 等）。
3. 清理菜单 750 行复制、any、超长函数、死代码、未导出 parts。
4. 修 CI：bun only、check --write=false、test-affected 并集、check-classlist 按组件、publish 工作流。
5. 给测试加“反固化”审查：修 bug 时先改错误断言；禁止快照替代行为断言；关键 ARIA/键盘/FormData 必须有真实 DOM 用例。

## 8. 已验证的误报（避免过度修复）

以下曾被怀疑但经编译/运行验证不是缺陷，修复时不要误改：

- Tailwind 的裸 [a]:/[button]: 变体作用在元素自身（:is(a)），不是后代选择器；Badge/Item/Marker/BubbleContent 用法正确。
- AvatarImage 用户传 onError 不会被内部 handler 顶掉；Solid 的 spread 会追加监听器，两者都执行。
- ImagePreload 的 link 不会被包进 div 插到 head；Solid Portal 对 HTMLHeadElement 有特判。
- Empty 系列没从 splitProps 摘 classList，但 Solid 的 assignProp 对 spread 里的 classList 有专门分支，运行时正常。
- Progress 的 aria-valuenow/aria-valuetext/data-progressing 编译成 getter，是响应式的。
- ToggleGroup 的 cancel/roving/RTL 处理正确；NumberInput/TimePicker/Combobox 的 details 语义大体正确。
- Checkbox 自引用 aria-labelledby 配 &lt;label for> 时能通过 label 命名；问题只在仅用 aria-label 时。
- Switch 的 &lt;Label for> 点击确实会切换（原生转发到隐藏 input 再冒泡）；问题只是名字/表单值。
- Carousel 的根 section 通过 spread 渲染 children，能正常工作；问题在 aria-hidden 与键盘。
- Pagination/ScrollArrows/Message 纯展示路径未发现高信号缺陷。

## 9. 审查限制

1. 本次没有在真实浏览器做像素级/布局级 e2e；涉及 getBoundingClientRect、offsetParent、动画、滚动裁剪的判断，以源码/规范/上游实现对照为主，个别标“疑似”。
2. 没有新增仓库内测试；关键交互用 /tmp 下的临时 Vitest 探针复现，未提交。
3. 没有修改任何源码；dist/ 是构建产物，P0 的“覆盖”是实际执行 bun run build + build:positioner 后观察到的。
4. 60 个组件均有覆盖，但“干净”只代表本次审查未发现高信号问题，不等于绝对无缺陷。
5. 复核建议：先修 P0，再按第 1 阶段补键盘/ARIA 回归用例；不要用“测试全绿”当作修复完成的依据，必须先让错误断言失败。

## 10. 附：本次审查的专项记录

- 浮层（dialog/alert-dialog/sheet/drawer/popover/hover-card/tooltip）
- 菜单（dropdown-menu/context-menu）
- 表单（checkbox/radio-group/switch/slider/number-input/input/textarea/input-group/field/label/button/toggle/toggle-group）
- 选择器（select/combobox/calendar/date-picker/time-picker）
- 导航（accordion/tabs/collapsible/sidebar/breadcrumb/pagination/scroll-area/scroll-arrows/resizable/carousel）
- 展示（table/data-table/image/avatar/badge/card/separator/skeleton/spinner/kbd/empty/item/marker/progress/aspect-ratio/button-group/alert/attachment/bubble）
- 反馈（toast/message/message-scroller/questionnaire）
- 平台（positioner/utils/hooks/构建/CI/文档）

每组的详细原始记录保存在 /tmp/audit-*.md（临时文件，不属于仓库交付物）；本报告是汇总与去重后的版本。


