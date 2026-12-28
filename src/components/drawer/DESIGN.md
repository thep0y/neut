# Drawer 组件设计方案

> 状态:**P1 已实现**(受控/非受控、modal+锁滚动、四方向、进出场、拖拽关闭、全部部件)
> 移植目标:shadcn Base UI 版 Drawer(底层是 Base UI `Drawer`,原为 Vaul)
> 关联代码:`src/components/drawer/`

## 1. 结构(每个部件一个目录)

```
Drawer（Root）
├── DrawerTrigger / DrawerClose     # 多态，默认 Button
├── DrawerOverlay                   # 遮罩
├── DrawerSwipeHandle               # 拖拽把手
└── DrawerContent                   # Portal + Overlay + Viewport + Popup + Content
    ├── DrawerHeader / DrawerFooter
    └── DrawerTitle / DrawerDescription
```
低层部件 `DrawerPortal` / `DrawerOverlay` / `DrawerSwipeHandle` 也单独导出。

## 2. 状态与交互

- 受控/非受控:`open` / `defaultOpen` / `onOpenChange(open, details)`;`details` 对齐仓库
  既有 `ChangeEventDetails`(`reason` / `cancel()` / `isCanceled`)。
- `swipeDirection`: `down`(默认) / `up` / `left` / `right`,驱动面板定位与进出场方向。
- 面板默认四周留白(边距由 `--drawer-inset` 控制,默认 `0.75rem`)、四角圆角 + 完整描边;
  传 `class="[--drawer-inset:0px]"` 可回到 shadcn 默认的贴边形态。
- `modal`(默认 true):显示遮罩 + **锁定页面滚动** + **打开期间背景 `inert`** + 点击外部关闭;
  `disablePointerDismissal` 可禁止点击遮罩/外部关闭(仍可 Esc/Close)。
- 打开时:`useScrollLock` 锁文档滚动并拦截浮层外滚轮/触摸,`[data-slot="drawer-popup"]` 内可滚动。
- 背景 inert:模态打开期间经内部 `useModalInert(() => open() && modal())` 对 `document.body` 下
  非浮层/非 Toaster 宿主持锁;`modal=false` 不持锁。打开前的焦点快照 effect 创建在持锁 effect 之前
  (真实浏览器 inert 会把焦点移回 body,必须先记 previousFocus);持锁 effect 又创建在关闭兜底还焦
  effect 之前,`open=false` 关闭起点先释放 inert 再还焦。与 Dialog 按 `show`(退场结束)释放不同,
  退场过渡期间面板仍挂载但背景已恢复可交互(与 Popover 的取舍一致)。
- 进出场:面板用 `transform` 过渡(按方向移出视口);打开时先以关闭位置挂载、rAF 后切到打开位置。
  关闭时保留挂载直到 `transitionend` 再卸载。
- 拖拽关闭:pointer 起手 → 沿轴位移 → 抬手超过阈值(面板尺寸 30% 或 80px)关闭,否则回弹;
  从可交互元素起手、或内容还能沿拖拽方向继续滚动时不触发。
- 触摸设备:拖拽期间用非 passive 的 `touchmove` 阻止原生滚动,否则浏览器会在第一次 move 后
  接管滚动并派发 `pointercancel`;只拦截沿关闭方向的位移,反方向仍交给内容原生滚动。

## 3. 无障碍

- Popup:`role="dialog"`、`aria-modal`(modal 时)、`aria-labelledby`/`aria-describedby`
  (由 Title/Description 挂载时注册)、`tabindex="-1"`;打开后聚焦面板,关闭后焦点还给触发器;模态打开时背景宿主 `inert`。
- Trigger:`aria-haspopup="dialog"`、`aria-expanded`、`aria-controls`、`data-state`。
- 遮罩 `aria-hidden`;Esc 关闭。

## 4. 与 Base UI / Vaul 的差异

- 不依赖 `@base-ui/react`;用仓库的 `useScrollLock` 实现 modal 锁滚动。
- 组件名与 data-slot 对齐 shadcn(`drawer` / `drawer-trigger` / `drawer-content` /
  `drawer-popup` / `drawer-overlay` / `drawer-swipe-handle` 等),`swipeDirection` 取值一致。

## 5. 后续待实现

- **snapPoints / snapPoint / onSnapPointChange / snapToSequentialPoints**:多段吸附。
- **嵌套抽屉与堆叠**(`data-nested-drawer-open` / 父级缩放与 peek)。
- `modal="trap-focus"`;完整的拖拽物理(速度、超调 bleed、`data-expanded`)。
- `DrawerContent` 的 `initialFocus` 等 Base UI 细粒度 props;RTL 细节。
- dev 示例补齐(Snap Points / Nested)与交互走查。

## 6. 测试

测试位于 `tests/components/drawer/`(含 `drawer.integration.test.tsx`):

- 打开/关闭、遮罩、焦点进入与还焦、滚动锁、退场 `transitionend` 卸载;
- 模态打开时宿主 `inert`、面板宿主不被 `inert`;关闭 `open=false` 后立即释放(退场动画仍挂载);
  `modal=false` 不产生 `inert`;Escape 关闭后 `transitionend` 还焦时背景已解除 `inert`;现有
  「触发器已移除时还原打开前元素」等焦点恢复用例继续通过;
- 拖拽关闭、方向、阈值与 `disablePointerDismissal`。
