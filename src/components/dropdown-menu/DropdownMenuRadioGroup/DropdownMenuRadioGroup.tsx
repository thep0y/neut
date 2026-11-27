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
  const rest = createMemo(() => ({
    ...omit(
      props,
      "class",
      "children",
      "value",
      "defaultValue",
      "onValueChange",
      "disabled",
    ),
  }));

  // 初始快照只取一次：body 顶层读取不会被追踪，用 untrack 明确表达意图。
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
          {...rest()}
        >
          {props.children}
        </div>
      </ContextMenuGroupContext>
    </ContextMenuRadioGroupContext>
  );
}
