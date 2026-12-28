import { createMemo, createSignal, untrack, type Accessor } from "solid-js";
import { createChangeEventDetails } from "~/utils";
import type {
  ComboboxProps,
  ComboboxValueChangeReason,
} from "./Combobox.types";

export interface ComboboxValueOptions<T> {
  props: ComboboxProps<T>;
  itemToStringValue: Accessor<(item: T) => string>;
  reference: Accessor<HTMLElement | undefined>;
}

/**
 * 受控/非受控 value 与输入框文本。
 *
 * 输入文本是 value 的派生值 + 用户正在编辑时的临时覆盖：没有覆盖时直接显示
 * 当前 value 的文本（受控 value 外部变化会自动跟随）；用户输入时记录当时的
 * value 快照，value 一旦变化，覆盖自动失效。这样不需要 effect 回写 inputValue。
 */
export function useComboboxValue<T>(options: ComboboxValueOptions<T>) {
  const [editing, setEditing] = createSignal<{
    value: T | T[] | null | undefined;
    text: string;
  } | null>(null);
  const [filterValue, setFilterValue] = createSignal("");
  // 内部值按 unknown 存：createSignal 的泛型重载不接受含 undefined 的联合，
  // 而读取侧本来就要按受控/非受控收窄，没必要为此引入 any。
  // defaultValue 只读一次作为初始值：untrack 声明一次性快照，
  // 父级后续改 default 不覆盖本地选中值。
  const [internalValue, setInternalValue] = createSignal<unknown>(
    untrack(() => options.props.defaultValue ?? null),
  );
  const value = createMemo<T | T[] | null | undefined>(() =>
    options.props.value !== undefined
      ? options.props.value
      : (internalValue() as T | T[] | null | undefined),
  );

  const selectedText = createMemo(() => {
    const current = value();
    return current == null || Array.isArray(current)
      ? ""
      : options.itemToStringValue()(current as T);
  });
  const inputValue = createMemo(() => {
    const draft = editing();
    // 多选时的输入框是搜索草稿，不随选中数组变化而失效（例如移除 chip 后保留过滤词）。
    if (draft !== null && (options.props.multiple || draft.value === value())) {
      return draft.text;
    }
    return selectedText();
  });
  const setInputValue = (text: string) => setEditing({ value: value(), text });

  const setValue = (
    next: T | T[] | null,
    reason: ComboboxValueChangeReason = "none",
    event?: Event,
  ): boolean => {
    const details = createChangeEventDetails(
      reason,
      event,
      options.reference(),
    );
    // 先回调再落状态：调用方可以在 details.cancel() 里否决本次变更
    options.props.onValueChange?.(next, details);
    if (details.isCanceled) return false;
    if (options.props.value === undefined) setInternalValue(next as unknown);
    return true;
  };

  return {
    value,
    setValue,
    filterValue,
    setFilterValue,
    selectedText,
    inputValue,
    setInputValue,
  };
}
