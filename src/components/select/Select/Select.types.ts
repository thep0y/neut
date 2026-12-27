import type { Accessor, ParentProps } from "solid-js";
import type { ChangeEventDetails } from "~/utils";

export type SelectOptionValue = string | number;

export type SelectValueChangeReason =
  "item-press" | "trigger-press" | "clear-press" | "none";

export type SelectOpenChangeReason =
  | "trigger-press"
  | "item-press"
  | "escape-key"
  | "outside-press"
  | "tab-key"
  | "none";

export type SelectValueChangeDetails =
  ChangeEventDetails<SelectValueChangeReason>;
export type SelectOpenChangeDetails =
  ChangeEventDetails<SelectOpenChangeReason>;

export interface SelectItemMeta<
  T extends SelectOptionValue = SelectOptionValue,
> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SelectProps<T extends SelectOptionValue = string>
  extends ParentProps {
  /**
   * 受控选中值；传入 null 表示受控模式下清空已选值。
   * 不传（undefined）则内部自管理（非受控模式）。
   */
  value?: T | null;
  /** 非受控模式下的初始选中值 */
  defaultValue?: T;
  onValueChange?: (value: T, details: SelectValueChangeDetails) => void;
  /** 受控 open 状态；不传则内部自管理 */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: SelectOpenChangeDetails) => void;
  disabled?: boolean;
  /**
   * 打开时是否锁定页面滚动，默认 true：锁住文档滚动并拦截浮层之外的
   * 滚轮/触摸滚动，面板自身仍可滚动。
   */
  lockScroll?: boolean;
  /**
   * 已选项的标签表。选项延迟挂载（`SelectContent deferItems`）或选项尚未
   * 挂载时，`SelectValue` 仍能据此显示 label，而不是退回原始 value。
   */
  items?: SelectItemMeta<T>[];
}

export interface SelectContextValue<
  T extends SelectOptionValue = SelectOptionValue,
> {
  value: Accessor<T | null | undefined>;
  setValue: (
    value: T,
    reason?: SelectValueChangeReason,
    event?: Event,
  ) => boolean;
  open: Accessor<boolean>;
  setOpen: (
    value: boolean,
    reason?: SelectOpenChangeReason,
    event?: Event,
  ) => boolean;
  disabled: Accessor<boolean>;
  contentId: string;
  /** trigger 元素的 id，供 listbox 的 aria-labelledby 引用 */
  triggerId: string;
  /** SelectValue 元素的 id：role="combobox" 不允许从内容取名，trigger 用它做 aria-labelledby */
  valueId: string;
  /** 是否有 SelectValue 挂载（决定 trigger 用 labelledby 还是 aria-label 兜底） */
  valueMounted: Accessor<boolean>;
  /** SelectValue 挂载/卸载时登记，供 trigger 计算可访问名称 */
  setValueMounted: (mounted: boolean) => void;
  reference: Accessor<Element | undefined>;
  setReference: (el: Element | undefined) => void;
  floating: Accessor<HTMLElement | undefined>;
  setFloating: (el: HTMLElement | undefined) => void;
  /** 已注册的选项列表（响应式 store），SelectContent/SelectValue 都要读 */
  items: SelectItemMeta<T>[];
  /** 根组件是否传入了 items 标签表；决定关闭态能否卸载选项树 */
  itemsProvided: Accessor<boolean>;
  /**
   * 取某个 value 的展示 label：已注册项优先，其次 `items` prop，
   * 再次最近一次注册过的缓存（选项卸载后仍保留，供 SelectValue 使用）。
   */
  labelOf: (value: T) => string | undefined;
  /**
   * 登记/更新一个选项：同 value 已存在时就地更新 label/disabled（不替换容器），
   * 否则追加。就地更新避免 store 里出现"字段等价的新对象"，那会让所有读取该
   * 选项的部件重跑（Solid 2 报 IMMUTABLE_UPDATE_IN_STORE）。
   */
  upsertItem: (item: SelectItemMeta<T>) => void;
  /** 按 value 注销选项（组件卸载时调用） */
  unregisterItem: (value: T) => void;
  /** 键盘/鼠标悬停高亮的项 */
  activeValue: Accessor<T | undefined>;
  setActiveValue: (v: T | undefined) => void;
  /** 选项 DOM id：listbox/aria-activedescendant 使用 */
  optionId: (v: T) => string;
  /** 按 value 读取选中标记（store 投影，只通知变化的项） */
  isSelected: (v: T) => boolean;
  /** 按 value 读取高亮标记（store 投影，只通知变化的项） */
  isActive: (v: T) => boolean;
  /** 选中某项后调用：设值、关闭、把 focus 还给 trigger */
  selectValue: (value: T, event?: Event) => void;
  /** 单纯关闭（不选择任何值），键盘 Esc / 点击外部时用 */
  close: (reason?: SelectOpenChangeReason, event?: Event) => void;
}
