# 定位器（`packages/positioner`）

Neut 的浮层不依赖 floating-ui，而是自研了一套更小的、面向 Solid 的定位引擎。
它位于 private workspace 包 `@neut/positioner`，入口：

```ts
import { createPositioner, offset, flip, shift } from "@neut/positioner";
```

组件内部仍可从 `~/lib` 这个兼容出口消费；`@neut/ui` 发布时会把它打进 dist，
消费者不需要单独安装。`@neut/positioner` 目前不单独发布，复制源码时复制
`packages/positioner/src` 并把 `@neut/positioner` 映射到该目录即可。

## createPositioner

```ts
const pos = createPositioner(reference, floating, {
    placement: "bottom-start", // 默认 "bottom"
    strategy: "absolute",      // 或 "fixed"；不确定时用 "fixed"
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    autoUpdate: true,           // 默认 true，也可以传细粒度配置
});
```

参数：

| 参数 | 类型 | 说明 |
| :--- | :--- | :--- |
| `reference` | `Accessor<ReferenceElement \| null \| undefined>` | 锚点元素或虚拟元素 |
| `floating` | `Accessor<HTMLElement \| null \| undefined>` | 浮层元素 |
| `placement` | `Placement \| Accessor<Placement>` | 首选位置 |
| `strategy` | `"absolute" \| "fixed" \| Accessor` | 定位策略 |
| `middleware` | `Middleware[] \| Accessor` | 按顺序执行 |
| `autoUpdate` | `boolean \| AutoUpdateOptions` | 滚动/尺寸变化时重新计算 |

返回值（全部是 Solid 细粒度信号）：

```ts
interface Positioner {
    x: Accessor<number>;
    y: Accessor<number>;
    placement: Accessor<Placement>;          // middleware 调整后的最终位置
    strategy: Accessor<Strategy>;
    middlewareData: Accessor<MiddlewareData>; // 整对象；不建议直接订阅
    isPositioned: Accessor<boolean>;          // 首次定位完成前可先隐藏浮层
    // 细粒度派生值：组件应优先读这些，避免 middlewareData 每次 update 新对象造成扇出
    referenceHidden: Accessor<boolean>;       // hide.referenceHidden
    escaped: Accessor<boolean>;               // hide.escaped
    matchWidth: Accessor<number | undefined>; // matchWidth.width
    arrow: Accessor<{ x?: number; y?: number; side?: Side } | undefined>; // arrow 中间件结果
    itemAlignPanelHeight: Accessor<number | undefined>; // itemAlign.panelHeight
    update: () => void;
    floatingStyles: Accessor<{ position: Strategy; top: string; left: string; transform: string }>;
}
```

`floatingStyles()` 用 `transform: translate(...)` 而非 `top/left`，避免触发布局。
`strategy` 直接由 `options.strategy` 派生，不维护第二份可写状态。

`update()` 只能从事件处理器或 effect apply 调用；不要在组件体、memo/effect compute 中直接调用，否则会触发 `REACTIVE_WRITE_IN_OWNED_SCOPE`。

`createPositioner` 只负责坐标，不负责显隐/动画。实际组件采用两层结构：

```tsx
<div style={pos.floatingStyles()}>   {/* 外层只定位 */}
    <div data-open={open()} class="animate-in …"> {/* 内层做视觉与动画 */}
        …
    </div>
</div>
```

## Middleware

| Middleware | 作用 | 常用参数 |
| :--- | :--- | :--- |
| `offset(value)` | 主轴/交叉轴偏移 | 数字，或 `{ mainAxis, crossAxis }` |
| `flip(options?)` | 空间不足时翻到对侧 | `padding`、`fallbackPlacements` |
| `shift(options?)` | 沿视口边界平移 | `padding`、`mainAxis`/`crossAxis`（按 placement 推导主轴）、`limiter` |
| `size(options?)` | 把可用空间写入 `middlewareData.size.availableWidth/Height` | `padding`、`apply` |
| `hide(options?)` | 锚点离开视口时标记 `middlewareData.hide` | `padding`、`strategy` |
| `arrow(options)` | 计算箭头相对浮层的偏移 | `element`、`padding` |
| `containingBlockOffset()` | 修正祖先 transform/filter 等创建的“意外包含块”偏移 | 建议放在 middleware 数组最后 |

顺序会影响结果。常用顺序：`offset → flip → shift → arrow`；需要限制尺寸时把 `size` 放在 `flip/shift` 之前；`containingBlockOffset` 放最后，因为它修正的是最终落地坐标。

### flip 的能力边界

- 只比较**主轴**溢出，一次计算最多翻转一次（`flipped` 后不再翻），不做 cross-axis /
  alignment fallback；
- 默认边界是视口，可通过 `boundary` 传入自定义矩形；
- `fallbackPlacements` 会按顺序尝试候选，命中第一个完全无主轴溢出的候选；
  全都有溢出时选溢出最小的，若都不优于当前方向则不翻。

需要“先翻轴再换对齐”的完整 floating-ui 行为时，应在业务层显式组合候选 placement，
而不是依赖 flip 的默认能力。

`shift` 的 `mainAxis` 指 placement 的摆放轴（`top`/`bottom` 为 y，`left`/`right` 为 x），与 floating-ui 一致；`limiter` 收到本次平移增量（`x`/`y` 为相对原坐标的差值），可返回更小的增量来限制平移幅度。

## 自动更新

`autoUpdate(reference, floating, update, options)` 监听：

- 祖先滚动容器 `scroll`（`ancestorScroll`，默认 true）；滚动事件按 rAF 合并，一帧最多重算一次
- 祖先 `ResizeObserver`（`ancestorResize`，默认 true）
- reference/floating 自身尺寸（`elementResize`，默认 true）
- `window.resize`（`windowResize`，默认 true）
- `window.visualViewport` 的 `resize` / `scroll`（`visualViewport`，默认 true；移动端软键盘、地址栏变化）

虚拟元素没有 DOM 祖先，除非提供 `contextElement`，否则只监听 `window.resize`。

`autoUpdate` 在 `window` / `document` 缺失的 SSR 环境直接返回 no-op；元素判断用
`nodeType === 1`，兼容 iframe 等跨 realm 场景。

## 虚拟锚点

右键菜单、光标跟随等场景用 `createVirtualElement`：

```ts
const anchor = createVirtualElement({
    x: event.clientX,
    y: event.clientY,
    contextElement: event.currentTarget,
});
```

`contextElement` 让 `autoUpdate` 能找到可滚动祖先（虚拟元素自身没有父节点链）。

虚拟元素的坐标来自闭包，`createPositioner` 不会感知坐标变化。光标跟随/拖拽场景需要
在坐标变化后由调用方自己调用 `update()`，或重新创建虚拟元素；不要期望定位器轮询。

## 边界与方向

- `placement` 是 `top` / `right` / `bottom` / `left` 及其 `-start` / `-end` 组合。
- 业务组件的 `side` 额外支持逻辑方向 `inline-start` / `inline-end`，由组件按 `dir` 解析成 left/right（RTL 下相反）。
- `rect` / `boundary` 由 `utils/dom` 计算；有 `visualViewport` 时用它作为边界，
  并叠加 `offsetLeft` / `offsetTop`（`absolute` 还要再加页面滚动），避免软键盘弹出后浮层被键盘盖住。
  `isOverflowElement` 同时被浮层定位与 `useScrollLock` 复用。
