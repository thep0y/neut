import { type Accessor, createEffect } from "solid-js";
import { FLOATING_CONTENT_SELECTOR } from "~/utils/floating-layer";

/**
 * 模态浮层的背景 inert 管理。
 *
 * Dialog / AlertDialog / Sheet 打开时，页面里除浮层与 Toaster 之外的宿主内容
 * 都应不可交互（`inert`），否则键盘与读屏用户仍能操作被遮罩盖住的按钮。
 * - 只处理 `document.body` 的直接子节点；Portal 浮层通常是 body 的直接子节点，
 *   或包在 Portal 容器里，因此用「自身匹配或子树包含」识别浮层宿主；
 * - Toaster 的宿主也不能 inert，否则模态打开时 toast 上的操作按钮会失效；
 * - Drawer 的遮罩是 body 的直接子节点（与 viewport 平级），也要保持可点：
 *   遮罩关闭逻辑由 Drawer 根的 document 监听处理，但用户自己的 onClick 仍应收到事件；
 * - 嵌套模态用模块级引用计数，内层关闭不提前解除外层；
 * - 原本就带 `inert` 的节点不记录，释放时保持原样。
 */
const TOASTER_SELECTOR = '[data-slot="toaster"]';
const OVERLAY_SELECTOR = '[data-slot="drawer-overlay"]';

let activeCount = 0;
const inertedHosts = new Set<Element>();

const noop = () => {};

/** 判断 body 的直接子节点是否应跳过：浮层宿主与 Toaster 不能 inert。 */
function isExcludedHost(element: Element): boolean {
  return (
    element.matches(TOASTER_SELECTOR) ||
    element.matches(OVERLAY_SELECTOR) ||
    element.matches(FLOATING_CONTENT_SELECTOR) ||
    element.querySelector(OVERLAY_SELECTOR) !== null ||
    element.querySelector(FLOATING_CONTENT_SELECTOR) !== null
  );
}

/** 把当前 body 下可 inert 的宿主子节点设为 inert；只记录由我们加上去的节点。 */
function inertHosts(body: HTMLElement): void {
  for (const child of body.children) {
    if (child.hasAttribute("inert") || isExcludedHost(child)) continue;
    child.setAttribute("inert", "");
    inertedHosts.add(child);
  }
}

/**
 * 取得一层模态背景 inert 锁，返回幂等的释放函数。
 *
 * SSR / body 尚未就绪时安全降级为 no-op；嵌套调用按引用计数，最后一层释放时
 * 只移除由本模块加上去的 `inert`，原本就 inert 的节点保持原样。
 */
export function acquireModalInert(): () => void {
  const body = typeof document === "undefined" ? undefined : document.body;
  if (!body) return noop;

  activeCount += 1;
  // 每次 acquire 都重新扫描：嵌套模态打开时，期间新增的宿主节点也应被 inert；
  // 已 inert 的节点（含本模块记录的）会被跳过，不会重复记录。
  inertHosts(body);

  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeCount -= 1;
    if (activeCount > 0) return;
    for (const element of inertedHosts) element.removeAttribute("inert");
    inertedHosts.clear();
  };
}

/**
 * 在组件内按 `active` 持有模态背景 inert 锁：`active` 为 true 时 acquire，
 * 变为 false 或 owner 卸载时释放。
 *
 * 仅供 Popover / Drawer 根组件内部复用，不通过 `~/hooks` 公开导出；
 * Dialog 家族仍由 `useFocusTrap` 的 `inertBackground` 统一管理。
 * 调用方要把本 hook 放在"关闭还焦"的 effect 之前，让 `active` 变 false 时
 * 先释放 inert、再执行还焦逻辑（否则真实浏览器会忽略对 inert 区域的 focus）。
 */
export function useModalInert(active: Accessor<boolean>): void {
  createEffect(
    () => active(),
    (isActive) => {
      if (!isActive) return;
      return acquireModalInert();
    },
  );
}
