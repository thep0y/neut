# ScrollArea 组件设计方案（SRP）

> 状态：**已实现**
> 参考：shadcn/ui 的 `ScrollArea`（原生滚动 + 自绘滚动条）
> 关联代码：`src/components/scroll-area/`

## 1. 背景与约束

- 不引入虚拟滚动库；视口用原生滚动，滚动条为自绘元素（可键盘聚焦、可拖拽）。
- jsdom 无布局，因此指标采集与交互算法必须可独立测试（纯函数 + 注入尺寸）。

## 2. SRP 分工

| 关注点     | 归属文件                                                                                   | 职责                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| 状态       | `ScrollArea/ScrollArea.context.ts`                                                         | hovering / dragging / 两轴 metrics / viewportRef 下发                                            |
| 指标采集   | `ScrollArea/useScrollAreaMetrics.ts`                                                       | `scroll` 监听 + `ResizeObserver`（视口与内容元素）+ `MutationObserver`（内容替换）               |
| 指标计算   | `ScrollArea/ScrollArea.utils.ts`                                                           | 纯函数 `computeMetrics(client, scrollPos, scrollSize)` → `{thumbRatio, thumbOffset, scrollable}` |
| 滚动条渲染 | `ScrollBar/ScrollBar.tsx`                                                                  | track/thumb DOM、可见性、ARIA、样式                                                              |
| 拖拽/键盘  | `ScrollBar/useScrollBarInteraction.ts` + `scroll-bar.thumb-drag.ts` + `ScrollBar.utils.ts` | pointer 拖拽会话、track 点击定位、键盘滚动                                                       |
| 根渲染     | `ScrollArea/ScrollArea.tsx`                                                                | hover/drag 状态、`data-slot`、orientation 样式                                                   |

## 3. 指标模型

```
thumbRatio  = client / scroll        (0–1)
thumbOffset = scrollPos / (scroll - client)  (0–1，除零时回退 0)
scrollable  = scroll > client
```

- `ResizeObserver` 同时观察视口与**内容元素**；内容元素必须等 Solid 挂载完成
  （`onSettled`）后再取 `firstElementChild`——ref 阶段读到的是随后被替换的占位节点。
- 内容被整体替换时用 `MutationObserver` 重新绑定观察目标。

## 4. 交互

- 拖拽 thumb：pointerdown 捕获 → move 换算滚动位置 → up/cancel/lostpointercapture 统一收尾；
- 点击 track：按点击比例平滑滚动；
- 键盘：方向键/PageUp/PageDown/Home/End/Enter（`scrollFromKeyboard` 纯函数）；
- 悬停或拖拽时滚动条可见（`data-hovering` / `data-dragging`），否则透明淡出；thumb 拖拽时输出 presence 属性 `data-active`（样式走 `data-active:bg-muted-foreground`）。
- 滚动条/thumb 的颜色全部走语义 token（`border` / `ring` / `muted-foreground` / `foreground`），跟随主题切换。

## 5. 关键决策

1. **拖拽会话独立成文件**：pointer capture、窗口监听、卸载兜底都在 `scroll-bar.thumb-drag.ts`，
   hook 只接线，便于单测。
2. **多源滚动同步**：滚动条用视口 `scrollTop/scrollLeft` 驱动，不反向写 transform，避免抖动。
3. **用户事件组合**：`onPointerDown`/`onKeyDown` 先用户后内部，`preventDefault()` 短路。
4. **滚动条可键盘聚焦**：`tabindex` 随 `scrollable` 切换，`aria-controls` 指向视口。

## 6. 测试

测试位于 `tests/components/scroll-area/`：

- 指标纯函数边界（无内容、刚好一屏、超长内容、除零）；
- ResizeObserver/MutationObserver 触发重算；
- thumb 拖拽、track 点击、键盘滚动与边界 clamp；
- 用户 handler 共存与 `preventDefault()` 取消内部行为。
