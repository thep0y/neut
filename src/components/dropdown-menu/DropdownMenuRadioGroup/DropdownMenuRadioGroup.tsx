import { createMemo, createSignal, omit, untrack } from "solid-js";
import {
  ContextMenuGroupContext,
  ContextMenuRadioGroupContext,
} from "~/components/context-menu/context-menu.context";
import type {
  ContextMenuGroupContextValue,
  ContextMenuRadioGroupContextValue,
} from "~/components/context-menu/context-menu.types";
import { createChangeEventDetails } from "~/components/context-menu/context-menu.utils";
import type { DropdownMenuRadioGroupProps } from "./DropdownMenuRadioGroup.types";

export function DropdownMenuRadioGroup(props: DropdownMenuRadioGroupProps) {
  const rest = omit(
    props,
    "class",
    "children",
    "value",
    "defaultValue",
    "onValueChange",
    "disabled",
  );

  // 默认值只读一次作为初始值：untrack 声明一次性快照，
  // 父级后续改 defaultValue 不覆盖本地选中项（setter 覆盖成本地选中项）。
  const [internalValue, setInternalValue] = createSignal(
    untrack(() => props.defaultValue),
  );
  const value = createMemo(() =>
    props.value !== undefined ? props.value : internalValue(),
  );

  const [labelId, setLabelId] = createSignal<string>();
  const groupCtx: ContextMenuGroupContextValue = { labelId, setLabelId };

  const ctx: ContextMenuRadioGroupContextValue = {
    value,
    setValue: (next, event) => {
      const details = createChangeEventDetails("item-press", event);
      props.onValueChange?.(next, details);
      if (details.isCanceled) return false;
      if (props.value === undefined) setInternalValue(() => next);
      return true;
    },
    disabled: () => !!props.disabled,
  };

  return (
    <ContextMenuRadioGroupContext value={ctx}>
      <ContextMenuGroupContext value={groupCtx}>
        <div
          role="group"
          aria-labelledby={labelId()}
          data-slot="dropdown-menu-radio-group"
          class={props.class}
          {...rest}
        >
          {props.children}
        </div>
      </ContextMenuGroupContext>
    </ContextMenuRadioGroupContext>
  );
}
