# Hooks

所有 hooks 都从 `@neut/ui`（或 `@neut/ui/hooks`）导出。

## useScrollLock

浮层打开时锁定页面滚动，关闭后恢复。对齐 Base UI 的 modal 行为。

```ts
import { useScrollLock } from "@neut/ui";

useScrollLock(open, { allowedSelector: '[data-slot="popover-content"]' });
```

- 多个浮层可同时持锁（引用计数），全部释放后才恢复页面滚动。
- 锁定的元素：`html` 自己建立了滚动上下文时锁 `html`，否则锁 `body`（与 positioner 的 `isOverflowElement` 同一口径）。
- 用 `scrollbar-gutter: stable` 抵消滚动条消失带来的抖动；不支持时给 `body` 补右内边距。
- `allowedSelector` 命中的容器内仍可滚动（通常是浮层自身）。

## useScrollEdges

跟踪滚动容器上下是否还有内容，用于滚动提示箭头。

```ts
const { canScrollUp, canScrollDown, refresh } = useScrollEdges(target);
```

- 监听 `scroll`（passive）、`ResizeObserver`（容器与首个子元素）、`MutationObserver`（子节点增删）。
- 使用迟滞阈值：进入（有内容）需超过 4px，退出回落到 1px 以内，避免边界处抖动。
- `target` 为 `Accessor<HTMLElement | undefined>`；元素变化时会重建观察器。

## useFontLoader

按语言加载 Google Fonts 并写入 `data-lang`。

```ts
useFontLoader({
  langs: ["zh-hans", "en"],
  targetRef: document.body, // 可选，默认 document.documentElement
  apply: true, // false 时只预加载，不改 data-lang
});
```

支持的 `Lang`：`en`、`fr`、`de`、`ru`、`zh-hans`、`zh-hant`、`ja`、`ko`、`hi`、`bn`、`th`、`ar`、`fa`、`he`。

- 只把第一个合法语言写到 `data-lang`（决定字体与行高），其余用于预加载。
- 模块级缓存已加载字体族，避免重复插入 `<link>`。
- 卸载时恢复 `data-lang` 原值。
- 非生产环境遇到未知语言会 `console.warn`。

## useOutsidePress

浮层外部点击关闭的统一入口。只负责开关监听与“是否在外部”的判断，不调用
`stopPropagation`，外部点击仍会到达真实目标。

```ts
useOutsidePress({
  enabled: () => open(),
  isOutside: (event) => !trigger()?.contains(event.target as Node),
  onOutside: (event) => close(event),
  eventName: "pointerdown", // 可选：pointerdown | contextmenu | mousedown
  capture: true, // 默认捕获阶段
});
```

## usePresence

浮层退出动画期间保持挂载，等待 `animationend` / `transitionend` 或兜底超时后
再返回 `false`，供 `<Show>` 卸载内容。

```ts
const mounted = usePresence({
  visible: () => open(),
  element: () => contentEl(),
  waitFor: "animation", // 默认 animation；Drawer 用 transition
  fallbackMs: 300, // 可选，默认 EXIT_FALLBACK_MS
  suppressExitAnimation: () => skipExit(), // 可选：抢占时立即卸载
  clearSuppressExitAnimation: () => clearSkipExit(),
});
```

- 首次渲染 `visible=false` 时立即视为已退出；元素还没挂载时也不等待。
- 兜底卸载优先按元素自身的 `animation/transition duration + delay` 计算（加 50ms 缓冲），
  没有有效时长时才用 `fallbackMs`（默认 300ms），自定义长动画不会被提前卸载。
- `skipWhenNoAnimation` 为 `true` 时，若元素没有实际 CSS animation 则立即卸载。

## useHoverIntent

Tooltip / HoverCard 共用的 hover 延迟状态机，管理 open/close 定时器与立即开关；
定时器随组件 owner 释放。

```ts
const intent = useHoverIntent({
  open,
  disabled,
  commit: (next, reason, event) => setOpen(next, reason, event),
  openDelay: () => 700,
  closeDelay: () => 150,
});
```

## useMenuFocusReturn

菜单关闭后归还焦点：内部关闭路径由调用方 `restoreFocus()`；受控 open 被外部
置 false 时 effect 兜底，焦点掉到 body 或仍在即将卸载的内容里才归还。

```ts
const { restoreFocus, markClosedInternally } = useMenuFocusReturn({
  open,
  finalFocus,
  trigger,
});
```

## useEscapeLayer

共享 Escape 层栈：后打开的浮层压在先打开的上面，只有栈顶层处理 `Escape`。
Dialog / Popover / Select 等浮层都通过它注册，避免一次 `Escape` 把整叠浮层全部关掉。

```ts
useEscapeLayer({
  enabled: () => open(),
  onEscape: (event) => setOpen(false),
});
```

- 只有 `enabled()` 为 `true` 的层参与栈；层被禁用或卸载时自动出栈。
- 输入法组合中的 `Escape` 与已被 `preventDefault()` 的 `Escape` 会被忽略。
- 查询当前是否有打开的层：`hasOpenEscapeLayer(): boolean`。它是一次性读取，不参与响应式追踪，适合在事件处理器里调用。
  需要响应 `Escape` 的全局快捷键处理器应先检查它并让路，避免同一次按键既关浮层又触发页面级操作：

```ts
import { hasOpenEscapeLayer } from "@neut/ui";

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && hasOpenEscapeLayer()) return;
  // 页面级快捷键逻辑
});
```

## useFocusTrap

模态浮层的焦点边界：`Tab` / `Shift+Tab` 在容器内首尾循环；打开时记住来源，
关闭时按 `restoreFocus` 决定是否归还。

```ts
const { handleKeyDown } = useFocusTrap(open, {
  restoreFocus: true, // 关闭时还原打开前焦点，默认 true
  inertBackground: true, // 打开时把浮层之外的宿主内容设为 inert（模态 Dialog 用）
});
```

把 `handleKeyDown` 绑到浮层容器的 `onKeyDown` 上即可。

- `inertBackground`：打开时把 `document.body` 下除浮层宿主（`FLOATING_CONTENT_SELECTOR`：
  Dialog / AlertDialog / Sheet / Drawer 以及菜单、Select、Popover 等二级浮层）和 `[data-slot="toaster"]` 之外的直接子节点设为
  `inert`；原本已带 `inert` 的节点保持原样，嵌套模态按引用计数、最后一层关闭才恢复，
  SSR 与 `document.body` 尚未就绪时安全降级为 no-op。
- 顺序约定：先记录打开前的焦点再 inert 背景，cleanup 时先解除背景 inert 再还原焦点；
  否则真实浏览器会忽略对 inert 区域内元素的 `focus()`。
- `Dialog` / `AlertDialog` / `Sheet` 经 `DialogSurface` 默认开启（`inertBackground: true`），
  跟随 `show` 在退场动画结束、surface 卸载时才释放。
- `Drawer` 与 `modal` 的 `Popover` 由根组件在 `open()` 期间持锁（`modal=false` 不持锁），
  在 `open=false` 关闭起点立即释放：退场动画期间面板/浮层仍可能挂载，但背景已恢复可交互。
  它们不使用 `useFocusTrap` 的 `inertBackground`（`PopoverContent` 仍只用 `useFocusTrap`
  做 Tab 循环与还焦），避免重复持锁与还焦时序冲突。
