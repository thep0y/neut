import { createMemo, createSignal, type Accessor } from "solid-js";

export interface UseComboboxActiveIndexOptions<T> {
  open: Accessor<boolean>;
  autoHighlight: Accessor<boolean>;
  filteredItems: Accessor<T[]>;
  isItemDisabled: (item: T) => boolean;
  /** 禁用项集合版本号；变化后旧的高亮 override 失效 */
  disabledVersion: Accessor<number>;
}

/**
 * 高亮 = 用户覆盖 + 派生默认值的组合：
 * - 用户键盘/悬停写入 override（带当前 open/filter/disabled 快照 token）；
 * - token 变化（打开、过滤、禁用项变化）后旧 override 自动失效，
 *   退回 autoHighlight 派生的第一个可用项；
 * - 关闭时 derive 直接给 -1，不需要 effect 复位。
 *
 * 这样 autoHighlight 不再用 effect 回写内部下标，也避免了下游先看到
 * “新过滤结果 + 旧高亮”的撕裂帧。
 */
export function useComboboxActiveIndex<T>(
  options: UseComboboxActiveIndexOptions<T>,
) {
  // autoHighlight 需要随过滤结果重新落点，因此 token 包含过滤器快照；
  // 非 auto 模式下用户高亮跨过滤保留（与旧的内置 signal 行为一致）。
  const activeToken = createMemo(() =>
    options.autoHighlight()
      ? {
          open: options.open(),
          filtered: options.filteredItems(),
          disabled: options.disabledVersion(),
        }
      : { open: options.open() },
  );
  const autoActiveIndex = createMemo(() => {
    if (!options.open() || !options.autoHighlight()) return -1;
    const list = options.filteredItems();
    return list.findIndex((item) => !options.isItemDisabled(item));
  });
  const [activeOverride, setActiveOverride] = createSignal<{
    token: unknown;
    index: number;
  }>();
  const activeIndex = createMemo(() => {
    if (!options.open()) return -1;
    const override = activeOverride();
    if (override && override.token === activeToken()) return override.index;
    return autoActiveIndex();
  });
  const setActiveIndex = (index: number) =>
    setActiveOverride({ token: activeToken(), index });

  return { activeIndex, setActiveIndex };
}
