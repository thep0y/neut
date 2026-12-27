import { cn, dataBoolean } from "~/utils";
import { createEffect } from "solid-js";
import { useComboboxContext } from "../Combobox/Combobox.context";
import { createComboboxKeyboard } from "../combobox.keyboard";

export function ComboboxChipsInput(props: {
  placeholder?: string;
  class?: string;
  id?: string;
  name?: string;
  required?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}) {
  const ctx = useComboboxContext("ComboboxChipsInput");
  const { activeOptionId, onKeyDown } = createComboboxKeyboard(ctx);
  let inputEl: HTMLInputElement | undefined;

  createEffect(
    () => ({ open: ctx.open(), reference: ctx.reference() }),
    ({ open, reference }) => {
      if (!open || !reference) return;
      if (reference.getAttribute("data-slot") === "combobox-trigger") {
        inputEl!.focus();
      }
    },
  );

  const handleKeyDown = (event: KeyboardEvent) => {
    // 输入框为空时按 Backspace 删除最后一颗 chip（chips 模式的常见约定）
    if (event.key === "Backspace" && ctx.inputValue() === "") {
      const current = ctx.value();
      if (Array.isArray(current) && current.length > 0) {
        event.preventDefault();
        ctx.setValue(current.slice(0, -1) as never, "chip-remove", event);
      }
      return;
    }

    onKeyDown(event);
  };

  return (
    <input
      ref={(el) => {
        inputEl = el;
      }}
      data-slot="combobox-chip-input"
      role="combobox"
      id={props.id}
      name={props.name}
      required={props.required}
      aria-label={props["aria-label"]}
      aria-labelledby={props["aria-labelledby"]}
      aria-describedby={props["aria-describedby"]}
      aria-expanded={dataBoolean(ctx.open())}
      aria-controls={ctx.open() ? ctx.listId : undefined}
      aria-autocomplete="list"
      aria-activedescendant={activeOptionId()}
      class={cn("min-w-16 flex-1 bg-transparent outline-none", props.class)}
      placeholder={props.placeholder}
      disabled={ctx.disabled()}
      value={ctx.inputValue()}
      onInput={(e) => {
        const next = e.currentTarget.value;
        ctx.setInputValue(next);
        ctx.setFilterValue(next);
        ctx.setActiveIndex(-1);
        ctx.setOpen(true, "input-change", e);
      }}
      onFocus={(event) => {
        if (!ctx.open()) ctx.setOpen(true, "input-focus", event);
      }}
      onClick={(event) => {
        if (!ctx.open()) ctx.setOpen(true, "trigger-press", event);
      }}
      onKeyDown={handleKeyDown}
    />
  );
}
