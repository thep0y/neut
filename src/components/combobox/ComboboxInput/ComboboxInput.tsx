import { Show, createEffect, merge, untrack } from "solid-js";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "~/components/input-group";
import { cn, createRefEffect, dataBoolean } from "~/utils";
import { useComboboxContext } from "../Combobox/Combobox.context";
import { ComboboxClear } from "../ComboboxClear";
import { createComboboxKeyboard } from "../combobox.keyboard";
import type { JSX } from "@solidjs/web";

export function ComboboxInput(props: {
  placeholder?: string;
  disabled?: boolean;
  showClear?: boolean;
  class?: string;
  id?: string;
  name?: string;
  required?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: string | boolean;
  children?: JSX.Element;
}) {
  const ctx = useComboboxContext("ComboboxInput");
  const local = merge({ showClear: false }, props);
  const disabled = () => ctx.disabled() || !!local.disabled;
  let groupEl: HTMLElement | undefined;
  let inputEl: HTMLInputElement | undefined;

  // 只有 reference 是真正的“外部锚点”（Trigger）时才抢焦点；
  // 无 Trigger 时 reference 会回退成输入组自身，不能据此自动聚焦。
  createEffect(
    () => ({ open: ctx.open(), reference: ctx.reference() }),
    ({ open, reference }) => {
      if (open && reference && reference !== groupEl && inputEl) {
        inputEl.focus();
      }
    },
  );

  const { activeOptionId, onKeyDown } = createComboboxKeyboard(ctx);

  const hasValue = () => {
    const current = ctx.value();
    if (current == null) return false;
    if (Array.isArray(current)) return current.length > 0;
    return current !== "";
  };

  const ariaInvalid = () => {
    const value = local["aria-invalid"];
    if (typeof value === "boolean") return value ? "true" : "false";
    if (
      value === "true" ||
      value === "false" ||
      value === "grammar" ||
      value === "spelling"
    ) {
      return value;
    }
    return undefined;
  };

  return (
    <InputGroup
      ref={createRefEffect((el) => {
        groupEl = el;
        // 不能在 effect 的追踪范围内读 reference 再写它，否则 cleanup 会把
        // 刚写入的元素清掉，形成 set/clear 无限循环。
        untrack(() => {
          if (!ctx.reference()) ctx.setReference(el);
        });

        return () => {
          untrack(() => {
            if (ctx.reference() === el) ctx.setReference(undefined);
          });
        };
      })}
      class={cn("w-auto", local.class)}
    >
      <InputGroupInput
        ref={(el) => {
          inputEl = el;
        }}
        // combobox 语义：输入框是 combobox 本体，浮层里的列表是它的 listbox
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
        // 高亮项通过 aria-activedescendant 表达（焦点始终留在输入框上）
        aria-activedescendant={activeOptionId()}
        placeholder={local.placeholder}
        disabled={disabled()}
        aria-invalid={ariaInvalid()}
        value={ctx.inputValue()}
        onInput={(value, event) => {
          const next = String(value);
          ctx.setInputValue(next);
          ctx.setFilterValue(next);
          ctx.setActiveIndex(-1);
          ctx.setOpen(true, "input-change", event);
          if (!ctx.multiple() && next.trim() === "") {
            ctx.setValue(null);
            ctx.setFilterValue("");
          }
        }}
        onFocus={(event) => {
          if (!ctx.open()) ctx.setOpen(true, "input-focus", event);
        }}
        onClick={(event) => {
          if (!ctx.open()) ctx.setOpen(true, "trigger-press", event);
        }}
        onKeyDown={onKeyDown}
      />
      <InputGroupAddon align="inline-end">
        <Show when={local.showClear && hasValue() && !disabled()}>
          <ComboboxClear />
        </Show>
      </InputGroupAddon>
      {local.children}
    </InputGroup>
  );
}
