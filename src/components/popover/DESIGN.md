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

| 关注点     | 归属文件                                                               | 职责                                                                 |
| ---------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 类型契约   | `Popover/Popover.types.ts`、`PopoverContent/PopoverContent.types.ts`   | props/context 形状                                                   |
| 根状态     | `Popover/Popover.tsx` + `Popover.context.ts`                           | 受控/非受控 open、disabled、modal、滚动锁、关闭后焦点归还、contentId |
| 触发器     | `PopoverTrigger/usePopoverTrigger.ts`                                  | 点击/键盘开关；用 addEventListener 避免占用用户 `onClick`            |
| 内容状态机 | `PopoverContent/usePopoverContent.ts`                                  | positioner、`usePresence` 进出场、Escape 层、点击外部关闭            |
| 定位中间件 | `PopoverContent/PopoverContent.utils.ts`                               | offset → flip → shift → size → hide 的组装                           |
| 渲染       | `PopoverContent/PopoverContent.tsx`、`PopoverTitle/Description/Header` | DOM/ARIA/样式                                                        |
| 样式       | `PopoverContent.styles.ts` 等                                          | 与逻辑解耦                                                           |

## 3. 关闭路径

| 来源           | 行为                                                          |
| -------------- | ------------------------------------------------------------- |
| Escape         | `useEscapeLayer` 栈顶处理（嵌套时只关最内层）                 |
| 点击外部       | `pointerdown` 捕获阶段判断 target 是否在 content 内；在则忽略 |
| 触发器再次点击 | toggle                                                        |
| 受控/程序调用  | `onOpenChange(false)`                                         |

非 modal Popover 关闭后若焦点掉到 `body`（Escape/程序化关闭造成），归还给触发器；
若焦点仍在内容区或外部点击目标上，不抢焦点。

## 4. 定位与无障碍

- `PopoverContent` 用 `createPositioner(reference, floating, …)`；支持 `side`/`align`/`sideOffset`/`alignOffset`/`collisionPadding`。
- 两层结构：定位层只做 transform，内层播放动画；`referenceHidden` 时隐藏。
- 内容 `role="dialog"`（modal 时）或普通浮层语义；`aria-labelledby`/`aria-describedby`
  指向 `PopoverTitle`/`PopoverDescription`；`data-slot="popover-content"`。

## 5. 关键决策

1. **滚动锁默认开启**：与 shadcn 一致；`allowedSelector` 指向 content，浮层自身可滚动。
2. **焦点归还仅限"焦点丢失"**：避免外部点击关闭时把焦点从用户点击目标上抢回来。
3. **事件用 addEventListener**：触发器上的用户 `onClick` 与内部开关互不覆盖。
4. **受控判定 `props.open !== undefined`**：`commit` 只在非受控时写内部状态。

## 6. 测试

测试位于 `tests/components/popover/`：

- 受控/非受控、disabled、modal 与 `lockScroll`；
- Escape/外部点击/触发器 toggle 三条关闭路径与嵌套层栈；
- 关闭后焦点归还（焦点在 body 时归还、外部点击时不抢）；
- 定位 props 透传与 `data-slot`/ARIA。
