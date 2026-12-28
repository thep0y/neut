# Popover 组件设计方案（SRP）

> 状态：**已实现**
> 移植目标：**base-ui**（`Popover` 的 modal/non-modal、`lockScroll`、关闭后焦点归还）
> 关联代码：`src/components/popover/`

## 1. 背景与约束

- 手写实现，不引入 base-ui / radix / kobalte；定位走 `packages/positioner`。
- 根组件不渲染 DOM，只做状态容器（与 base-ui Root 一致）。
- 与 Tooltip 的差异：Popover 可交互、可点击外部关闭、可选 modal；与 Dialog 的差异：默认不锁滚动？——
  实际上默认 `lockScroll=true`（与 shadcn 一致），可用 `lockScroll={false}` 关闭。

## 2. SRP 分工

| 关注点     | 归属文件                                                               | 职责                                                                                                                                          |
| ---------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 类型契约   | `Popover/Popover.types.ts`、`PopoverContent/PopoverContent.types.ts`   | props/context 形状                                                                                                                            |
| 根状态     | `Popover/Popover.tsx` + `Popover.context.ts`                           | 受控/非受控 open、`defaultOpen` 快照、disabled、modal、滚动锁、modal 背景 inert 锁、关闭后焦点归还、`contentId`（getter，可被自定义 id 覆盖） |
| 触发器     | `PopoverTrigger/usePopoverTrigger.ts`                                  | 点击/键盘开关；用 addEventListener 避免占用用户 `onClick`                                                                                     |
| 内容状态机 | `PopoverContent/usePopoverContent.ts`                                  | positioner、`usePresence` 进出场、Escape 层、点击外部关闭                                                                                     |
| 定位中间件 | `PopoverContent/PopoverContent.utils.ts`                               | offset → flip → shift → size → hide 的组装                                                                                                    |
| 渲染       | `PopoverContent/PopoverContent.tsx`、`PopoverTitle/Description/Header` | DOM/ARIA/样式、内容 id 注册与 attr 保护、Title/Description id 响应式同步                                                                      |
| 焦点边界   | `PopoverContent/PopoverContent.tsx`                                    | modal 时复用 `useFocusTrap`（Tab 循环、关闭还焦）；背景 inert 由根组件的 `useModalInert` 持有，不重复开启                                     |
| 样式       | `PopoverContent.styles.ts` 等                                          | 与逻辑解耦                                                                                                                                    |

## 3. 关闭路径

| 来源           | 行为                                                          |
| -------------- | ------------------------------------------------------------- |
| Escape         | `useEscapeLayer` 栈顶处理（嵌套时只关最内层）                 |
| 点击外部       | `pointerdown` 捕获阶段判断 target 是否在 content 内；在则忽略 |
| 触发器再次点击 | toggle                                                        |
| 受控/程序调用  | `onOpenChange(false)`                                         |

非 modal Popover 关闭后若焦点掉到 `body`（Escape/程序化关闭造成），归还给触发器；
若焦点仍在内容区或外部点击目标上，不抢焦点。

modal Popover 打开期间由根组件持背景 inert 锁，`open=false` 关闭起点即释放（退场动画约 100ms，
期间背景恢复可交互），随后根还焦 / 内容 `useFocusTrap` 还焦；释放发生在还焦之前。

## 4. 定位与无障碍

- `PopoverContent` 用 `createPositioner(reference, floating, …)`；支持 `side`/`align`/`sideOffset`/`alignOffset`/`collisionPadding`。
- 两层结构：定位层只做 transform，内层播放动画；`referenceHidden` 时隐藏。
- 内容默认 `role="dialog"`，`aria-labelledby`/`aria-describedby` 指向
  `PopoverTitle`/`PopoverDescription`；`modal` 时输出 `aria-modal="true"` 与 `tabindex="-1"`。
  `role`、`aria-label` 以及调用方显式传入的 `aria-labelledby`/`aria-describedby` 仍可覆盖内部值。
- 内容 id 默认自动生成（`popover-<uniqueId>`）；调用方给 `PopoverContent` 传 `id` 时，
  `PopoverTrigger` 的 `aria-controls` 通过 context 的 `contentId` getter 与内容 id 保持同源联动。

## 5. 关键决策

1. **滚动锁默认开启**：与 shadcn 一致；`allowedSelector` 指向 content，浮层自身可滚动。
2. **焦点归还仅限"焦点丢失"**：避免外部点击关闭时把焦点从用户点击目标上抢回来。
3. **事件用 addEventListener**：触发器上的用户 `onClick` 与内部开关互不覆盖。
4. **受控判定 `props.open !== undefined`**：`commit` 只在非受控时写内部状态。
5. **`defaultOpen` 是一次性快照**：用 `untrack(() => props.defaultOpen ?? false)` 作为初始种子，
   父级后续变化不覆盖本地状态；显式 `untrack` 同时避免组件 body 顶层读响应式 props 触发
   `STRICT_READ_UNTRACKED`。
6. **自定义内容 id 走 context 响应式覆盖**：`Popover` 维护自动 id 与 `contentIdOverride`，
   `PopoverContent` 用 effect 登记 `props.id`（id 变化/卸载时更新/归还），Trigger 的
   `aria-controls` 与内容 `id` 都读同一个 `contentId`，保证两处 id 不失配；无自定义 id 时行为不变。
   为兼容既有外部消费方，`PopoverContextValue.contentId` 保持 `string`，Popover 侧用对象 getter
   在读取时追踪 `contentIdOverride` 信号，因此 JSX/effect 中读取仍会响应式更新。
7. **内部语义属性不可被 rest 覆盖**：`data-slot`/`data-open`/`data-closed`/`data-side`/
   `data-align`/`aria-modal`/`tabindex` 从 rest 中 omit，由组件按状态输出；
   `role`、`aria-label`、`aria-labelledby`、`aria-describedby` 保留既有用户覆盖行为。
8. **Title/Description id 响应式注册**：id 由 accessor 派生（`props.id || 自动 id`），
   effect 在 id 变化/卸载时同步 `titleId`/`descriptionId`，保证 `aria-labelledby` /
   `aria-describedby` 跟随更新且卸载后不悬空。
9. **焦点边界与背景 inert 分工**：`PopoverContent` 复用共享 `useFocusTrap`（Tab 循环 + 关闭还焦），
   不传 `inertBackground`；`Popover` 根在 `open() && modal()` 期间通过内部 `useModalInert`
   持背景 inert 锁，避免与内容焦点陷阱重复持锁或还焦时序冲突。根锁 effect 创建在根“关闭还焦”
   effect 之前，`open=false` 时先释放 inert 再还焦；`modal=false` 不持锁。
10. **背景 inert 释放时机**：与 Dialog 经 DialogSurface 随 `show`（退场结束）释放不同，Popover
    根按 `open=false` 关闭起点释放；退场动画约 100ms，期间背景恢复可交互可接受。
11. **`contentEl` 用 `createRefEffect` 清理**：内容卸载时清空元素引用，避免继续指向已 detach 的节点。

## 6. 测试

测试位于 `tests/components/popover/`：

- 受控/非受控、disabled、modal 与 `lockScroll`；
- Escape/外部点击/触发器 toggle 三条关闭路径与嵌套层栈；
- 关闭后焦点归还（焦点在 body 时归还、外部点击时不抢）；
- 定位 props 透传与 `data-slot`/ARIA。
- 父级用 signal 传 `defaultOpen` 时无 `STRICT_READ_UNTRACKED` 诊断，且默认值只用于初始化一次；
- `PopoverTitle`/`PopoverDescription` 的 id 响应式变化（含清空回退自动 id）与卸载清理；
- `PopoverContent` 自定义 id 落地、trigger `aria-controls` 联动（含响应式变更与关闭重开）；
- 公开 `usePopoverContext().contentId` 仍为 `string`，并在 effect 中随自定义 id 响应式更新；
- 用户传入 `aria-modal`/`tabindex`/`data-*` 不能覆盖内部语义，而 `role`/`aria-label`/
  `aria-labelledby`/`aria-describedby` 仍可由调用方覆盖；
- 关闭动画卸载后重新打开：旧内容节点失联、焦点落到新内容上；
- modal 打开时背景宿主 `inert`、popover portal 不被 `inert`，关闭 `open=false` 后立即移除；非 modal 不产生 `inert`；
- modal 下 Escape / 触发器关闭仍把焦点还给 trigger，且 focus 事件里读到背景已解除 inert（含受控打开的 `previousFocus` 还焦场景）；
- 模态 Popover 嵌套在 Dialog 内共享引用计数：关闭 Popover 不解除 Dialog 的 `inert`，Dialog 退场结束后才解除。
