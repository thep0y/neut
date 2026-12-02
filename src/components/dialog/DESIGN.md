# Dialog 组件设计方案（SRP）

> 状态：**已实现**
> 移植目标：**base-ui**（`Dialog` 的受控/非受控、`ChangeEventDetails`、Escape/遮罩关闭语义）
> 关联代码：`src/components/dialog/`

## 1. 背景与约束

- 手写实现，不引入 base-ui / radix / kobalte 运行时。
- 浮层能力复用共享 hooks：`useScrollLock`（引用计数 + 允许区域内滚动）、
  `useEscapeLayer`（后打开的浮层压在栈顶，Escape 只关最上层）、`useFocusTrap`（Tab 循环 + 焦点还原）。
- 与 Popover 的差异：Dialog 是模态层，默认锁滚动、焦点陷阱、`role="dialog"` + `aria-modal`。

## 2. SRP 分工

| 关注点    | 归属文件                                                             | 职责                                                                                            |
| --------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 类型契约  | `Dialog/Dialog.types.ts`、`DialogContent/DialogContent.types.ts` 等  | props 与 `DialogChangeEventReason`                                                              |
| 根状态    | `Dialog/Dialog.tsx` + `Dialog.context.ts`                            | open/show 两态、`setOpen(open, reason, event)`、滚动锁、Escape 层、退场动画复位                 |
| 触发器    | `DialogTrigger/useDialogTrigger.ts`                                  | 点击/键盘打开、`ChangeEventDetails` 取消语义                                                    |
| 关闭按钮  | `DialogClose/DialogClose.tsx`                                        | 点击关闭，`reason="close-press"`                                                                |
| 遮罩      | `DialogOverlay/DialogOverlay.tsx`                                    | 点击遮罩关闭（`dismissOnOverlayClick`，默认 false）、`pointer-events` 控制、用户 `onClick` 组合 |
| 表面/内容 | `DialogSurface/DialogSurface.tsx`、`DialogContent/DialogContent.tsx` | 定位层/动画层分离、标题与描述的 id 关联、`initialFocus`/最终焦点                                |
| 焦点管理  | `DialogSurface/useDialogFocus.ts`                                    | 包装 `useFocusTrap`：打开后聚焦首个可交互元素，关闭还原打开前焦点                               |
| Portal    | `DialogPortal/DialogPortal.tsx`                                      | 挂到 `document.body`（或自定义容器）                                                            |
| 样式      | `*.styles.ts`                                                        | 与逻辑解耦                                                                                      |

## 3. 两态模型：open 与 show

```
open  = 逻辑/动画状态（受控 prop 优先，否则内部 signal）
show  = 是否还保留在 DOM（memo 派生，不用 effect 回写）
```

- `show` 的生命周期：`open=true` 时恒为 true；`open=false` 后仍保持 true，
  直到 `animationDone`（`animationend` 或兜底超时）才变 false。
- 为什么用 memo 派生：若用 effect 在 open 变化后补写 show，下游会先看到
  "新 open + 旧 show"（Solid 2 的 `EFFECT_RELAY_TEAR` 诊断），中间渲染一帧错误状态。
- `animationDone` 在每次打开时复位，下一次关闭才能正常播放退场动画。
- 滚动锁定到 `show` 变 false：若关闭瞬间解锁，遮罩还在退场时正文滚动条就出现，页面会横向闪动。

## 4. 关闭路径与事件详情

所有关闭路径统一走 `setOpen(false, reason, event)`：

| 来源              | reason            |
| ----------------- | ----------------- |
| Escape            | `"escape-key"`    |
| 关闭按钮          | `"close-press"`   |
| 遮罩点击          | `"overlay-press"` |
| 外部受控/程序调用 | `"none"`          |

`createChangeEventDetails` 先回调再落状态：调用方在 `onOpenChange` 里
`details.cancel()` 可以否决本次变更（受控/非受控都一致）。

## 5. 嵌套与层栈

- Escape：`useEscapeLayer` 维护模块级栈，只有栈顶层处理；Dialog 里再开 Select/Popover 时，
  一次 Escape 只关最内层（见 `tests/components/overlay-stack.integration.test.tsx`）。
- 滚动锁：`useScrollLock` 引用计数，内层浮层关闭不会提前解锁外层。
- 焦点：焦点陷阱以 `DialogSurface` 为边界；关闭后还原到打开前的元素。

## 6. ARIA

- `DialogContent`：`role="dialog"`、`aria-modal="true"`、`aria-labelledby`/`aria-describedby`
  指向 `DialogTitle`/`DialogDescription` 生成的 id；未提供标题时开发期仍可渲染，但应补 `aria-label`。
- 遮罩 `role="presentation"`、`aria-hidden="true"`。
- 打开时焦点进入内容区，Tab 在边界内循环，Escape 可关闭（`dismissOnEscape={false}` 可禁用）。

## 7. 关键决策

1. **两层结构**：`DialogSurface` 负责定位/动画，`DialogContent` 负责视觉与 ARIA；动画 transform 不覆盖定位。
2. **Portal 参与 owner**：Portal 内的响应式更新随父作用域销毁，不会泄漏。
3. **用户事件组合**：遮罩/关闭/触发器的 `onClick` 先执行用户回调，`preventDefault()` 可阻止内部行为。
4. **`lockScroll` 默认 true**：与 shadcn 一致；需要背景可滚动时显式传 false。

## 8. 测试

测试位于 `tests/components/dialog/`（含 `dialog.integration.test.tsx`）：

- 受控/非受控开关、`onOpenChange` 的 `cancel` 语义；
- 关闭后保留挂载直到 `animationend`（jsdom 手动派发）、打开复位；
- Escape/遮罩/关闭按钮三条关闭路径与 `dismissOnEscape`/`dismissOnOverlayClick`；
- 焦点陷阱与还原、滚动锁引用计数、嵌套浮层的 Escape 栈（跨组件用例）。
