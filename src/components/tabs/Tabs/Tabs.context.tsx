import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  untrack,
  type Accessor,
  type ParentProps,
} from "solid-js";
import type { TabsValue } from "./Tabs.types";
import { createRequiredContext } from "~/utils/context";

interface TriggerEntry {
  /** accessor,支持运行时 value / disabled 翻转 */
  value: () => TabsValue;
  disabled: () => boolean;
  element: HTMLElement;
}

interface TriggerView {
  value: TabsValue;
  disabled: () => boolean;
  element: HTMLElement;
}

export interface TabsContextValue {
  /** 当前激活值(受控优先,否则内部状态) */
  value: Accessor<TabsValue | undefined>;
  setValue: (value: TabsValue) => void;
  isSelected: (value: TabsValue) => boolean;
  orientation: Accessor<"horizontal" | "vertical">;
  dir: Accessor<"ltr" | "rtl" | "auto">;
  loop: Accessor<boolean>;
  /**
   * 当前焦点高亮 tab,与激活值分离:
   * 默认(activateOnFocus=false)聚焦/键盘导航只更新高亮,不激活;
   * 激活只发生在点击(click)时。与 base-ui 的 highlighted/active 语义一致。
   */
  highlightedValue: Accessor<TabsValue | undefined>;
  setHighlightedValue: (value: TabsValue) => void;
  /** 按挂载顺序注册 trigger,返回注销函数;仅用于渲染期推导与键盘导航 */
  registerTrigger: (entry: TriggerEntry) => () => void;
  /** 已注册的 trigger 列表(挂载顺序) */
  getTriggers: () => TriggerView[];
  /** 无高亮时,该 value 是否为第一个可用 trigger(键盘 tabindex 起点) */
  isFirstEnabled: (value: TabsValue) => boolean;
  /** 该 value 对应的 trigger 当前是否可用(已注册且未 disabled) */
  isUsable: (value: TabsValue) => boolean;
  /** value -> triggerId / contentId 派生，SSR 与客户端首帧一致 */
  getTriggerId: (value: TabsValue) => string;
  getContentId: (value: TabsValue) => string;
}

const { Context: TabsContext, use: useTabsContextBase } =
  createRequiredContext<TabsContextValue>("Tabs");

export function TabsProvider(
  props: ParentProps & {
    defaultValue?: TabsValue;
    value?: TabsValue;
    onValueChange?: (value: TabsValue) => void;
    orientation: "horizontal" | "vertical";
    dir: "ltr" | "rtl" | "auto";
    loop: boolean;
  },
) {
  // defaultValue 只读一次作为初始值：untrack 声明一次性快照，
  // 父级后续改 default 不覆盖本地激活项（setter 覆盖成本地激活项）。
  const [internalValue, setInternalValue] = createSignal<TabsValue | undefined>(
    untrack(() => props.defaultValue),
  );
  // 高亮 = “用户最近一次 roving 导航到的 tab”覆盖，否则跟随激活值。
  // 不再用 effect 从 value 回写 highlightedValue（EFFECT_RELAY_TEAR / 晚一拍）。
  const [navigatedValue, setNavigatedValue] = createSignal<TabsValue | null>(
    null,
  );
  const [triggerOrder, setTriggerOrder] = createSignal<TriggerEntry[]>([]);
  const rootId = createUniqueId();
  const valueKey = (value: TabsValue) =>
    `${typeof value === "number" ? "n" : "s"}-${encodeURIComponent(String(value))}`;

  // 受控优先:props.value 存在时读外部值,否则读内部状态
  const value = (): TabsValue | undefined => props.value ?? internalValue();

  const setValue = (next: TabsValue) => {
    if (value() === next) return;
    // 受控模式:只通知外部,不改本地状态
    if (props.value !== undefined) {
      props.onValueChange?.(next);
      return;
    }
    setInternalValue(next);
    props.onValueChange?.(next);
  };

  const isSelected = (v: TabsValue) => value() === v;

  // 高亮派生：有本地导航覆盖时用覆盖值，否则直接用激活值（同一 flush 一致）。
  const highlightedValue = createMemo<TabsValue | undefined>(
    () => navigatedValue() ?? value(),
  );
  const setHighlightedValue = (next: TabsValue) => setNavigatedValue(next);

  // 激活值由外部/程序化改动时，只有焦点仍在本 tablist 的 tab 上才保留导航覆盖；
  // 焦点在别的 tablist 或页面上时清掉覆盖，让高亮跟随激活值。
  createEffect(
    () => ({ value: value(), triggers: triggerOrder() }),
    ({ value: current, triggers }) => {
      if (current === undefined) return;
      const active = document.activeElement;
      const focusInThisList = triggers.some(
        (entry) => entry.element === active,
      );
      if (!focusInThisList) setNavigatedValue(null);
    },
  );

  const registerTrigger = (entry: TriggerEntry) => {
    setTriggerOrder((prev) => [...prev, entry]);
    // 按 entry 身份注销：value 是 accessor，运行时变化不能拿旧值匹配。
    return () => setTriggerOrder((prev) => prev.filter((t) => t !== entry));
  };

  const triggers = createMemo(() =>
    triggerOrder().map((entry) => ({
      value: entry.value(),
      disabled: entry.disabled,
      element: entry.element,
    })),
  );

  // 组级派生：禁用状态变化时只重算一次，而不是每个 trigger 的 tabindex
  // 都各自全表 find/some。
  const enabledTriggers = createMemo(() =>
    triggerOrder().filter((entry) => !entry.disabled()),
  );
  const firstEnabledValue = createMemo(() => enabledTriggers()[0]?.value());
  const usableValues = createMemo(
    () => new Set(enabledTriggers().map((entry) => entry.value())),
  );

  const isFirstEnabled = (v: TabsValue) => firstEnabledValue() === v;
  const isUsable = (v: TabsValue) => usableValues().has(v);

  // 渲染期即可派生，不依赖 onSettled/effect：SSR 首帧也能输出正确的
  // aria-controls / aria-labelledby，水合前后 id 不变。
  const getTriggerId = (v: TabsValue) =>
    `tabs-trigger-${rootId}-${valueKey(v)}`;
  const getContentId = (v: TabsValue) =>
    `tabs-content-${rootId}-${valueKey(v)}`;

  const contextValue: TabsContextValue = {
    value,
    setValue,
    isSelected,
    orientation: () => props.orientation,
    dir: () => props.dir,
    loop: () => props.loop,
    highlightedValue,
    setHighlightedValue,
    registerTrigger,
    getTriggers: triggers,
    isFirstEnabled,
    isUsable,
    getTriggerId,
    getContentId,
  };

  return <TabsContext value={contextValue}>{props.children}</TabsContext>;
}

export const useTabsContext = (component = "Tabs") =>
  useTabsContextBase(component);
