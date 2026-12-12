import { createMemo, createSignal, createUniqueId } from "solid-js";
import { useEscapeLayer } from "~/hooks";
import { ComboboxContext } from "./Combobox.context";
import { useComboboxActiveIndex } from "./useComboboxActiveIndex";
import { useComboboxFiltering } from "./useComboboxFiltering";
import { useComboboxItemFlags } from "./useComboboxItemFlags";
import { useComboboxOpen } from "./useComboboxOpen";
import { useComboboxOptions } from "./useComboboxOptions";
import { useComboboxValue } from "./useComboboxValue";
import type {
  ComboboxContextValue,
  ComboboxOpenChangeReason,
  ComboboxProps,
  ComboboxValueChangeReason,
} from "./Combobox.types";
import type { JSX } from "@solidjs/web";

const DEFAULT_ITEM_TO_STRING = (item: unknown) => String(item);

export function Combobox<T = unknown>(props: ComboboxProps<T>): JSX.Element {
  const items = createMemo(() => props.items);
  const itemToStringValue = createMemo(
    () => props.itemToStringValue ?? DEFAULT_ITEM_TO_STRING,
  );

  const [reference, setReference] = createSignal<HTMLElement>();
  const {
    value,
    setValue,
    filterValue,
    setFilterValue,
    inputValue,
    setInputValue,
  } = useComboboxValue({ props, itemToStringValue, reference });

  const { open, setOpen, disabled, autoHighlight, multiple } = useComboboxOpen({
    props,
    reference,
  });

  const [floating, setFloating] = createSignal<HTMLElement>();
  const contentId = `combobox-content-${createUniqueId()}`;
  const listId = `combobox-list-${createUniqueId()}`;
  const {
    optionId,
    retainOptionId,
    releaseOptionId,
    disabledVersion,
    isItemDisabled,
    registerItemDisabled,
  } = useComboboxOptions(listId);
  /** 分组项的形状：`{ items: T[] }`，与 ComboboxCollection 的约定一致 */
  const { isGrouped, flatItems, filteredItems, getItemIndex } =
    useComboboxFiltering({
      items,
      itemToStringValue,
      filterValue,
    });

  const { activeIndex, setActiveIndex } = useComboboxActiveIndex({
    open,
    autoHighlight,
    filteredItems,
    isItemDisabled,
    disabledVersion,
  });

  const { selectedItems, isSelected, isItemActive, isItemSelected } =
    useComboboxItemFlags({ value, filteredItems, activeIndex });

  const close = (reason: ComboboxOpenChangeReason = "none", event?: Event) =>
    setOpen(false, reason, event);

  // Popup 级 Escape：焦点可能在 chip 移除按钮上，不能只依赖输入框的 onKeyDown。
  useEscapeLayer({
    enabled: open,
    onEscape: (event) => close("escape-key", event),
  });

  const selectItem = (
    item: T,
    event?: Event,
    reason: ComboboxValueChangeReason = "item-press",
  ) => {
    if (disabled() || isItemDisabled(item)) return;
    const removing = isSelected(item);
    const applied = setValue(
      props.multiple
        ? removing
          ? selectedItems().filter((selected) => selected !== item)
          : [...selectedItems(), item]
        : item,
      reason,
      event,
    );
    // 值变更被 cancel() 时，输入框的展示与关闭也不该跟着变，
    // 否则会出现"值没改但输入框被回填/面板被关掉"的不一致状态
    if (!applied) return;
    if (props.multiple) {
      // 移除 chip 时保留用户正在输入的过滤词；只有新增选中项才清空。
      if (!removing) {
        setInputValue("");
        setFilterValue("");
      }
    } else {
      setInputValue(itemToStringValue()(item));
      setFilterValue("");
      close("item-press", event);
    }
  };

  const ctx: ComboboxContextValue<T> = {
    items,
    flatItems,
    filteredItems,
    isGrouped,
    inputValue,
    setInputValue,
    filterValue,
    setFilterValue,
    open,
    setOpen,
    disabled,
    multiple,
    value,
    setValue,
    selectItem,
    isSelected,
    isItemActive,
    getItemIndex,
    isItemSelected,
    isItemDisabled,
    registerItemDisabled,
    itemToStringValue: (item) => itemToStringValue()(item),
    activeIndex,
    setActiveIndex,
    autoHighlight,
    reference,
    setReference,
    floating,
    setFloating,
    contentId,
    listId,
    optionId,
    retainOptionId,
    releaseOptionId,
    close,
  };

  // 子组件不感知 T（它们统一以 unknown 消费），Provider 的类型按 context 声明收窄。
  return (
    <ComboboxContext value={ctx as unknown as ComboboxContextValue}>
      {props.children}
    </ComboboxContext>
  );
}
