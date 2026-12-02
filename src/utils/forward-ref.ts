import { untrack } from "solid-js";
import type { JSX } from "@solidjs/web";

/**
 * 转发组件的 `ref` prop。
 *
 * ref 不是响应式数据：它在元素创建时只读一次。但通过 `merge` 视图或编译期
 * mergeProps 传来的 props 是响应式的，若在 ref 表达式/回调里直接读它，Solid 2
 * 会报 `STRICT_READ_UNTRACKED`（ref 回调本身运行在未跟踪作用域）。
 *
 * 这里显式 `untrack` 声明"只取一次"，并按 Solid 2 的约定支持嵌套数组
 * （递归展开，逐个调用回调）。
 */
export function forwardRef<T extends Element>(
  getRef: () => JSX.Ref<T> | undefined,
): (el: T) => void {
  return (el) => {
    untrack(() => {
      applyRef(getRef(), el);
    });
  };
}

/** 递归应用 Solid 的 Ref：回调直接调用，数组逐项展开；可赋值变量由调用方自行处理 */
function applyRef<T extends Element>(ref: JSX.Ref<T> | undefined, el: T): void {
  if (typeof ref === "function") {
    ref(el);
    return;
  }
  if (Array.isArray(ref)) {
    for (const item of ref) applyRef(item, el);
  }
}
