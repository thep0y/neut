import { FLOATING_CONTENT_SELECTOR } from "~/utils/floating-layer";

/**
 * 模态浮层的背景 inert 管理。
 *
 * Dialog / AlertDialog / Sheet 打开时，页面里除浮层与 Toaster 之外的宿主内容
 * 都应不可交互（`inert`），否则键盘与读屏用户仍能操作被遮罩盖住的按钮。
 * - 只处理 `document.body` 的直接子节点；Portal 浮层通常是 body 的直接子节点，
 *   或包在 Portal 容器里，因此用「自身匹配或子树包含」识别浮层宿主；
 * - Toaster 的宿主也不能 inert，否则模态打开时 toast 上的操作按钮会失效；
 * - 嵌套模态用模块级引用计数，内层关闭不提前解除外层；
 * - 原本就带 `inert` 的节点不记录，释放时保持原样。
 */
const TOASTER_SELECTOR = '[data-slot="toaster"]';

let activeCount = 0;
const inertedHosts = new Set<Element>();

const noop = () => {};

/** 判断 body 的直接子节点是否应跳过：浮层宿主与 Toaster 不能 inert。 */
function isExcludedHost(element: Element): boolean {
  return (
    element.matches(TOASTER_SELECTOR) ||
    element.matches(FLOATING_CONTENT_SELECTOR) ||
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
