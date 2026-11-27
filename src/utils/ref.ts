import { createSignal, createTrackedEffect, onCleanup } from "solid-js";

/**
 * 把一个"给元素挂监听器并返回清理函数"的 setup 函数适配成 ref 回调。
 *
 * Solid 2 禁止在 ref 回调里调用 `onCleanup`（ref 回调不拥有 owner），
 * 因此这里用 signal 记录元素，再在组件 body 的 tracked effect 里执行 setup，
 * 由 effect 的返回值负责解绑。
 */
export function createRefEffect<T extends HTMLElement = HTMLElement>(
  setup: (el: T) => () => void,
) {
  const [element, setElement] = createSignal<T | undefined>(undefined);
  let cleanup: (() => void) | undefined;
  const dispose = () => {
    const fn = cleanup;
    cleanup = undefined;
    fn?.();
  };

  createTrackedEffect(() => {
    const el = element();
    if (!el) return;
    cleanup = setup(el);
    return dispose;
  });
  // owner 销毁时 Solid 会先跑 onCleanup；显式再兜一层，保证 ref setup 的
  // 注销函数一定被调用（Solid 2 不保证 ref 回调会收到 undefined）。
  onCleanup(dispose);

  return (el: T) => setElement(() => el);
}

/**
 * 合并多个 ref，依次调用，谁都不会覆盖谁。
 *
 * 类型上写成 `Element | ((el: Element) => void)`，是为了匹配 Solid 的 ref
 * 类型约定（调用方在 JSX 里可以写 `ref={myVar}` 也可以写 `ref={(el) => ...}`）。
 * 但组件内部实际拿到的 props.ref，无论调用方是哪种写法，Solid 编译器都会
 * 统一规整成回调函数再转发进来（这是官方文档明确说明的行为：
 * https://docs.solidjs.com/concepts/refs#forwarding-refs），所以这里直接
 * 当函数调用即可，不需要再判断类型。
 */
export function mergeRefs(
  ...refs: Array<Element | ((el: any) => void) | undefined>
) {
  return (el: Element) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(el);
    }
  };
}
