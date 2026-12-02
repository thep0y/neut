# Carousel 组件设计方案（SRP）

> 状态：**已实现**
> 参考：shadcn/ui 的 `Carousel`（Embla 语义：index + itemSize + translate，不引入 Embla 运行时）
> 关联代码：`src/components/carousel/`

## 1. 背景与约束

- 手写实现，不引入 Embla / radix / kobalte；核心是"**索引 + 单项尺寸 → translate**"的模型。
- 组件不控制宽高：`CarouselContent` 依赖父容器宽度，`CarouselItem` 默认占满一屏。
- 需要同时支持：横向/纵向、循环、触摸拖拽、键盘、自动播放、指示点。

## 2. SRP 分工

| 关注点   | 归属文件                                                                                               | 职责                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| 类型契约 | `Carousel/Carousel.types.ts` 等                                                                        | props/context 形状                                                                                      |
| 根状态   | `Carousel/Carousel.context.tsx` + `useCarousel.ts`                                                     | `currentIndex` / `itemCount` / `itemSize` / `viewportSize`、`canScrollPrev/Next`、`scrollTo`、item 注册 |
| 尺寸测量 | `CarouselContent/useItemSizeMeasure.ts`                                                                | `ResizeObserver` 同时观察 viewport 与 track，测首个子项尺寸与视口尺寸                                   |
| 触摸拖拽 | `CarouselContent/useCarouselTouchDrag.ts`                                                              | 只接管 touch/pen 的 pointer 手势，产出 `dragOffset`/`dragging`，超过阈值切页                            |
| 键盘     | `Carousel/useKeyboardNavigation.ts`                                                                    | 方向键/Home/End；跳过输入框与已被处理的按键                                                             |
| 自动播放 | `Carousel/useAutoPlay.ts`                                                                              | 定时滚动 + hover/focus/页面隐藏/reduced-motion 暂停恢复                                                 |
| 渲染     | `Carousel.tsx`、`CarouselContent.tsx`、`CarouselItem.tsx`、`CarouselDots.tsx`、`CarouselPrevious/Next` | DOM/ARIA/样式                                                                                           |
| 样式     | `Carousel/Carousel.styles.ts`                                                                          | 与逻辑解耦                                                                                              |

## 3. 位移模型

```
translateX = -(currentIndex * itemSize) + dragOffset
```

- 用 `translate3d` 走合成层；`transition-transform duration-500`，拖动中加 `transition-none` 避免跟手迟滞。
- 用户传入的 `style` 必须**合并**进内部 transform（内部在后，胜出）——若被用户 style 覆盖，
  轮播会完全不位移。
- `visibleCount = Math.round(viewportSize / itemSize)`：用 round 而非 floor，
  消除亚像素测量误差导致"少算一屏"。
- `scrollTo`：`loop` 时对 count 取模（含负数），否则夹到 `[0, count-1]`。

## 4. 触摸拖拽

- 只处理 `pointerType !== "mouse"`：鼠标拖动会干扰桌面文本选择与点击，桌面用按钮/键盘。
- 视图 `touch-pan-y`（水平）/ `touch-pan-x`（垂直）：把另一方向的滚动留给页面。
- 位移超过 `max(24px, itemSize * 15%)` 切页，否则回弹；`pointercancel` 与卸载都要解绑。

## 5. 自动播放（WCAG 2.2.2）

暂停条件：hover、focus-within、`document.hidden`、`prefers-reduced-motion: reduce`；
任一解除后从剩余时间恢复（不是重新计时）。

## 6. 键盘与 ARIA

- 根 `section`：`aria-roledescription="carousel"`、`aria-label`（默认 "Carousel"）。
- `CarouselContent`：`aria-live="polite"` + `aria-atomic="true"`，翻页时播报。
- 方向键（按 orientation）切换，Home/End 到首/尾；输入框/可编辑区域内的按键不拦截。
- `CarouselDots`：`role="group"` + 普通按钮（不用 tablist），当前项 `aria-current="true"`；
  `aria-label`/`dotLabel(index)` 可覆盖默认英文文案。

## 7. 关键决策

1. **状态放 Context**：`Carousel` 只做 Provider + 根 DOM；`CarouselContent` 通过 context 读取
   index/size，避免把状态层层传 props。
2. **ref 必须是 signal**：键盘监听依赖根元素，ref 回调在挂载时才赋值；若按值传递会拿到
   `undefined` 且永不补挂（曾导致键盘导航完全失效）。
3. **itemCount 用函数式 setter**：`registerItem` 直接 `setItemCount(n => n + 1)`；
   Solid 2 会合并同一 tick 内的连续函数式写入，不再维护局部 `count` 影子变量。
4. **visibleCount 单一来源**：由 `useCarousel` 派生并放进 context，`CarouselItem` 只消费，
   取整与“未测量按 1”的语义不会在两处漂移。
5. **拖拽不抢鼠标**：桌面端保留文本选择与点击，只对触摸/笔启用。

## 8. 测试

测试位于 `tests/components/carousel/`：

- 位移与边界（loop/非 loop、Home/End、visibleCount 取整）；
- 触摸拖拽阈值、pointercancel、卸载解绑；
- 自动播放在 hover/focus/隐藏/reduced-motion 下的暂停与恢复；
- 键盘导航跳过输入框、根 ref 晚挂载；
- 指示点的 `aria-current`、`aria-label`/`dotLabel` 覆盖。
