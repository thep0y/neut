import { createMemo, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";

/**
 * 在 Provider 内部稳定子节点身份。
 *
 * Solid 2 的 children 可能是 accessor；父组件因状态更新重渲染时直接读取
 * `props.children` 会重新创建子组件。注册型组件（子组件挂载时向父级
 * 注册句柄）会因此“注册 → 父更新 → 子重建 → 再注册”循环。这个组件
 * 位于 Provider 内部，把子节点解析成元素后只缓存一次。
 */
export function StableChildren(props: { children: JSX.Element }): JSX.Element {
  const cached = createMemo(() => {
    const value = untrack(() => props.children) as unknown;
    return typeof value === "function"
      ? (value as () => JSX.Element)()
      : (value as JSX.Element);
  });
  return cached();
}
