# Tooltip 组件设计方案（SRP）

> 状态：**已实现**
> 移植目标：**base-ui**（`Tooltip` 的 hover/focus 语义 + `Tooltip.Provider` 延迟、
> `Tooltip.Group` 相邻跳过延迟），浮层定位使用自研 `packages/positioner`
> 关联代码：`src/components/tooltip/`

## 1. 背景与约束

- 手写实现，不引入 base-ui / radix / kobalte 运行时；定位统一走 `~/lib` 的 positioner 兼容出口。
- 交互语义对齐 shadcn/Radix 的使用方式：`<Tooltip><TooltipTrigger/><TooltipContent/></Tooltip>`。
- 两层结构是硬约束：外层只做 `transform: translate()` 定位，内层做视觉与进出场动画；
  同一元素不能同时承担定位与动画 transform。

## 2. SRP 分工

| 关注点     | 归属文件                                                                                                  | 职责                                                                                      |
| ---------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 类型契约   | `Tooltip/Tooltip.types.ts`、`TooltipContent/TooltipContent.types.ts` 等                                   | 只声明 props 与 context 形状                                                              |
| 根状态     | `Tooltip/Tooltip.tsx` + `Tooltip.context.ts`                                                              | 受控/非受控 open、open/close 延迟定时器、reference/floating 注册、`TooltipGroup` 抢位协调 |
| 全局默认   | `TooltipProvider/TooltipProvider.tsx`                                                                     | `delay` / `closeDelay` 默认值（700 / 150ms），通过 context 下发                           |
| 分组协调   | `TooltipGroup/TooltipGroup.context.ts`                                                                    | 同组相邻 trigger 切换时跳过 openDelay，并记录"从旧位置滑过来"的起点                       |
| 触发器事件 | `TooltipTrigger/useTooltipTrigger.ts`                                                                     | 用 `addEventListener` 绑定 pointer/focus/keydown，不占用用户的 `onXxx` prop               |
| 内容状态机 | `TooltipContent/useTooltipContent.ts`                                                                     | `isVisible`（逻辑可见）→ `animationState`（驱动 CSS）→ `mounted`（是否仍在 DOM）三态      |
| 进出场保留 | `TooltipContent/usePresence.ts`                                                                           | 退场动画期间保留挂载 + 兜底超时                                                           |
| 定位中间件 | `TooltipContent/TooltipContent.utils.ts`                                                                  | offset → flip → shift → arrow → hide 的组装与 `placement` 转换                            |
| 渲染       | `TooltipTrigger/TooltipTrigger.tsx`、`TooltipContent/TooltipContent.tsx`、`TooltipArrow/TooltipArrow.tsx` | 只做 DOM/ARIA/样式，不持有状态                                                            |
| 样式       | 组件内 `data-slot` + Tailwind 类                                                                          | 状态走 `data-state` / `data-side` / `data-align`                                          |

## 3. 状态机（内容层三态）

```
isVisible=false ──(open)──▶ isVisible=true ──(下一帧 rAF)──▶ animationState="open"
      ▲                                                        │
      └────── animationState="closed" ◀──(close)───────────────┘
mounted：isVisible 变 false 后仍为 true，直到退场动画结束/兜底超时才卸载
```

- 为什么 `animationState` 比 `isVisible` 晚一帧：箭头位置由 JS 计算（arrow middleware），
  内容淡入/缩放由 CSS 动画驱动。若动画在箭头测量前开始，箭头会在动画中途"跳"到正确位置。
  延迟一帧让箭头先注册并完成测量。
- 关闭方向不做延迟：`isVisible=false` 时立刻切 `data-state="closed"`，否则退场动画不触发。
- `mounted` 用 `<Show>` 控制：直接按 `isVisible` 卸载会导致退场动画来不及播放。

## 4. 事件与延迟

| 事件                    | 行为                                                                   |
| ----------------------- | ---------------------------------------------------------------------- |
| pointerenter（鼠标/笔） | 走 `openDelay`（Provider/根可覆盖）；`TooltipGroup` 内相邻切换跳过延迟 |
| pointerleave            | 走 `closeDelay`                                                        |
| focus / blur            | **跳过延迟**立即开/关（键盘可达性要求）                                |
| mousedown               | 立即关闭：用户开始点击说明要交互，tooltip 应让路                       |
| Escape                  | 关闭并 `stopPropagation`，避免外层 Escape 逻辑重复处理                 |

`mousedown → focus` 的顺序坑：点击可聚焦元素时浏览器会自动 focus，若不处理，
刚被 mousedown 关闭的 tooltip 会立刻被 focus 重新打开。用 `isPointerDown` 标记
"这次 focus 是点击的副作用"，键盘 Tab 触发的 focus 才打开。

触摸设备没有 hover 语义：`pointerenter` 对 `pointerType === "touch"` 直接忽略。

## 5. 定位与 ARIA

- `TooltipContent` 通过 `createPositioner(ctx.reference, ctx.floating, …)` 定位，
  `side` 默认 `top`、`align` 默认 `center`；`placement` 支持 `inline-start/inline-end` 这类逻辑值。
- `hide` 中间件的 `referenceHidden` 通过 `isVisible` 合并：锚点被滚出容器时逻辑上即视为关闭。
- ARIA：内容 `role="tooltip"` + 生成 id；触发器在打开时设置 `aria-describedby`。
  `TooltipTrigger` 默认渲染 `<Button>`（保留其 `data-slot="button"`），
  自定义 `component` 且未自带 slot 时补 `data-slot="tooltip-trigger"`；`TooltipArrow` 有 `data-slot="tooltip-arrow"`。

## 6. 关键决策

1. **事件用 addEventListener 而非 JSX handler**：调用方可以在 trigger 上自由传
   `onClick`/`onMouseEnter`，两套机制互不覆盖（AGENTS「事件绑定」约定）。
2. **定时器用 `window.setTimeout`**：显式拿 DOM 重载（`number`），避免与 `@types/node` 的
   `Timeout` 重载冲突。
3. **Group 抢位**：同一组内相邻 trigger 切换时跳过延迟并做位置过渡（`slideStyle`），
   但只在"旧 tooltip 还开着且属于同组"时成立，普通独立 Tooltip 不受影响。
4. **受控 open 不跳过回调**：`commit` 里先判断 `next !== open()`，避免重复回调。

## 7. 测试

测试位于 `tests/components/tooltip/`：

- 延迟打开/关闭、组内跳过延迟、touch 不触发；
- 键盘 focus/blur 立即开关、Escape 关闭且停止冒泡、mousedown 后 focus 不重开；
- 内容三态：退场期间保留挂载、动画结束后卸载、`referenceHidden` 视为关闭；
- ARIA（`role="tooltip"`、`aria-describedby`）与 `data-slot`（含自定义 component 分支）；
- 箭头方向/对齐/偏移（直接构造 Content context，覆盖 jsdom 无布局的分支）。
