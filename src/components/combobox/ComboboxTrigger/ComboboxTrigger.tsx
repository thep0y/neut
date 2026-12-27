import { ChevronDown } from "@lucide/solid";
import { cn, dataBoolean } from "~/utils";
import { useComboboxContext } from "../Combobox/Combobox.context";
import { InputGroupButton } from "~/components/input-group";
import type { JSX } from "@solidjs/web";

export function ComboboxTrigger(props: {
  children?: JSX.Element;
  class?: string;
  disabled?: boolean;
  /** 无障碍名称；默认 "Toggle options"（按钮可能只有图标） */
  "aria-label"?: string;
}) {
  const ctx = useComboboxContext("ComboboxTrigger");
  const hasContent = () => Boolean(props.children);
  return (
    <InputGroupButton
      ref={ctx.setReference}
      variant="outline"
      data-slot="combobox-trigger"
      // 触发器是弹出 listbox 的按钮；可能只有图标，必须显式给名称
      // 有可见内容时让内容提供名称，只有图标按钮才退回默认 aria-label。
      aria-label={
        props["aria-label"] ?? (hasContent() ? undefined : "Toggle options")
      }
      aria-haspopup="listbox"
      aria-expanded={dataBoolean(ctx.open())}
      aria-controls={ctx.open() ? ctx.listId : undefined}
      class={cn(
        "h-8 [&_svg:not([class*='size-'])]:size-4 active:not-aria-[haspopup]:translate-y-0",
        props.class,
      )}
      disabled={ctx.disabled() || props.disabled}
      onClick={(event) => ctx.setOpen(!ctx.open(), "trigger-press", event)}
    >
      {props.children}
      <ChevronDown
        data-slot="combobox-trigger-icon"
        class="pointer-events-none size-4 text-muted-foreground"
      />
    </InputGroupButton>
  );
}
