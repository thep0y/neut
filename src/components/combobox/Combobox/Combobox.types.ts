import type { Accessor, ParentProps } from "solid-js";
import type { ChangeEventDetails } from "~/utils";

/** 值变更的触发来源（对齐 Base UI 的 reason 取值风格） */
export type ComboboxValueChangeReason =
  | "item-press"
  | "trigger-press"
  | "clear-press"
  | "input-change"
  | "chip-remove"
  | "none";

/** 开合变更的触发来源 */
export type ComboboxOpenChangeReason =
  | "trigger-press"
  | "input-focus"
  | "input-change"
  | "item-press"
  | "clear-press"
  | "escape-key"
  | "outside-press"
  | "none";

export interface ComboboxProps<T = unknown> extends ParentProps {
  items: T[];
  value?: T | T[] | null;
  defaultValue?: T | T[];
  onValueChange?: (
    value: T | T[] | null,
    details: ChangeEventDetails<ComboboxValueChangeReason>,
  ) => void;
  multiple?: boolean;
  disabled?: boolean;
  /**
   * 打开时是否锁定页面滚动，默认 true：锁住文档滚动并拦截浮层之外的
   * 滚轮/触摸滚动，面板自身仍可滚动。
   */
  lockScroll?: boolean;
  autoHighlight?: boolean;
  itemToStringValue?: (item: T) => string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (
    open: boolean,
    details: ChangeEventDetails<ComboboxOpenChangeReason>,
  ) => void;
}

export interface ComboboxContextValue<T = unknown> {
  items: Accessor<T[]>;
  /** 分组展开后的全部叶子项（未过滤） */
  flatItems: Accessor<T[]>;
  /** 叶子项按当前输入过滤后的结果，键盘/高亮/Enter 都以此为下标 */
  filteredItems: Accessor<T[]>;
  isGrouped: Accessor<boolean>;
  inputValue: Accessor<string>;
  setInputValue: (value: string) => void;
  filterValue: Accessor<string>;
  setFilterValue: (value: string) => void;
  open: Accessor<boolean>;
  setOpen: (
    open: boolean,
    reason?: ComboboxOpenChangeReason,
    event?: Event,
  ) => void;
  disabled: Accessor<boolean>;
  multiple: Accessor<boolean>;
  value: Accessor<T | T[] | null | undefined>;
  setValue: (
    value: T | T[] | null,
    reason?: ComboboxValueChangeReason,
    event?: Event,
  ) => boolean;
  selectItem: (
    item: T,
    event?: Event,
    reason?: ComboboxValueChangeReason,
  ) => void;
  isSelected: (item: T) => boolean;
  /** 按 item 读取高亮标记（store 投影，只通知变化的项） */
  isItemActive: (item: T) => boolean;
  /** 当前过滤结果里某项的下标；O(1)，供 hover 高亮使用 */
  getItemIndex: (item: T) => number | undefined;
  /** 按 item 读取选中标记（store 投影，只通知变化的项） */
  isItemSelected: (item: T) => boolean;
  /** 选项自身是否 disabled（供键盘跳过与提交守卫） */
  isItemDisabled: (item: T) => boolean;
  /** ComboboxItem 挂载时登记 disabled 状态，返回取消登记函数 */
  registerItemDisabled: (item: T) => () => void;
  itemToStringValue: (item: T) => string;
  activeIndex: Accessor<number>;
  setActiveIndex: (index: number) => void;
  /** 打开/过滤时是否自动高亮第一个可用项 */
  autoHighlight: Accessor<boolean>;
  reference: Accessor<HTMLElement | undefined>;
  setReference: (el: HTMLElement | undefined) => void;
  floating: Accessor<HTMLElement | undefined>;
  setFloating: (el: HTMLElement | undefined) => void;
  contentId: string;
  /** listbox 元素的 id，供输入框的 aria-controls 指向 */
  listId: string;
  /** 某一项对应的 option 元素 id，供 aria-activedescendant 指向 */
  optionId: (value: unknown) => string;
  /** 选项挂载时登记 id 引用，卸载时释放；无引用后清理 optionIds */
  retainOptionId: (value: unknown) => string;
  releaseOptionId: (value: unknown) => void;
  close: (reason?: ComboboxOpenChangeReason, event?: Event) => void;
}
