import { createEffect, createSignal, onCleanup } from "solid-js";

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
  // 服务端没有真实元素，ref 回调仍会被调用；此时既不应挂监听，也不应在
  // render 阶段写 signal（Solid 2 SERVER_WRITE）。
  if (typeof window === "undefined") return () => {};
  // ownedWrite：下面的 onCleanup 会在 owner 卸载时清掉元素引用。Solid 2 默认
  // 禁止在受控作用域（组件 / 清理函数）里写信号，这个写入是刻意的收尾动作，
  // 显式声明后即可通过 REACTIVE_WRITE_IN_OWNED_SCOPE 守卫。
  const [element, setElement] = createSignal<T | undefined>(undefined, {
    ownedWrite: true,
  });

  // compute 只负责读取元素；effect 阶段挂监听并返回 cleanup。
  createEffect(
    () => element(),
    (el) => {
      if (!el) return;
      return setup(el);
    },
  );

  // owner 卸载时清掉元素引用，避免遗留已 detached 节点（effect 自身的
  // cleanup 会执行 setup 返回的 teardown，这里只负责释放 signal 引用）。
  onCleanup(() => setElement(undefined));

  return (el: T) => setElement(() => el);
}

/**
 * Solid 2 的 ref 类型是递归的：`Ref<T> = T | ((el: T) => void) | undefined | Ref<T>[]`，
 * 调用方可以写 `ref={[a, b]}` 组合多个回调（迁移指南推荐的替代 `use:` 的方式）。
 */
/**
 * 任意 ref 回调。写成 `(...args: never[]) => unknown` 是为了让
 * `(el: HTMLElement) => void` 这类具体签名可以直接传入（参数逆变），
 * 避免为了「能赋值」而重新引入 `any`。
 */
type RefCallback = (...args: never[]) => unknown;
type RefLike = Element | RefCallback | undefined | RefLike[];

/**
 * 合并多个 ref，依次调用，谁都不会覆盖谁。
 *
 * 数组形式的 ref（Solid 2 的 `Ref<T>[]`）会先摊平再逐个调用；非函数项
 * （变量 ref、undefined）按 Solid 的约定忽略。
 */
export function mergeRefs(...refs: RefLike[]) {
  return (el: Element) => {
    // 先转成 unknown[] 再 flat：递归的 RefLike 类型直接交给 flat 会触发
    // TS2589（类型实例化过深）。
    const flat = (refs as unknown[]).flat(Infinity) as Array<
      Element | RefCallback | undefined
    >;
    for (const ref of flat) {
      if (typeof ref === "function") {
        (ref as (el: Element) => void)(el);
      }
    }
  };
}
